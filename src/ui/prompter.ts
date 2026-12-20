// Full-screen prompter: fixed-pace scroll by default, voice follow as a beta.

import { track } from './analytics.ts';
import type { Token, WordInfo } from '../core/lib/stress.ts';
import { Follower, PaceMeter } from '../core/lib/follow.ts';
import { spaceHints } from './hints.ts';
import { renderTokens } from './render.ts';
import { t } from './i18n.ts';
import type { Settings } from './store.ts';

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;
interface SpeechRecognitionLike extends EventTarget {
  lang: string; continuous: boolean; interimResults: boolean; maxAlternatives: number;
  start(): void; stop(): void; abort(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
}

export function speechCtor(): SpeechRecognitionCtor | null {
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null) as SpeechRecognitionCtor | null;
}

/** Voice follow is a beta for Chromium browsers, where recognition is reliable. */
export function voiceSupported(): boolean {
  const ua = navigator.userAgent;
  return !!speechCtor() && /Chrome|Chromium|Edg\//.test(ua) && !/OPR\//.test(ua);
}

interface Options {
  tokens: Token[];
  settings: Settings;
  mine: Set<string>;
  onSettings: (s: Settings) => void;
  onClose: () => void;
}

export class Prompter {
  private root = document.getElementById('prompter') as HTMLDivElement;
  private scroller!: HTMLDivElement;
  private text!: HTMLDivElement;
  private words: HTMLElement[] = [];
  private playing = false;
  private countedPlay = false;
  private countedVoice = false;
  private activeTime = 0;
  private effective = false;
  private virtualIndex = 0; // fixed mode: fractional word index
  private lastFrame = 0;
  private raf = 0;
  private recog: SpeechRecognitionLike | null = null;
  private follower: Follower | null = null;
  private pace = new PaceMeter();
  private hideTimer = 0;
  private s: Settings;
  private keyHandler = (e: KeyboardEvent) => this.onKey(e);
  private lastFocus: Element | null = null;

  private o: Options;
  constructor(o: Options) {
    this.o = o;
    this.s = { ...o.settings };
  }

  open(): void {
    this.lastFocus = document.activeElement;
    const wordTokens = this.o.tokens.filter((t): t is WordInfo => t.kind === 'word');
    const voiceOk = voiceSupported();
    if (!voiceOk && this.s.mode === 'voice') this.s.mode = 'fixed';
    this.root.innerHTML = `
      <div class="p-scroller" tabindex="-1">
        <div class="p-pad-top"></div>
        <div class="p-text">${renderTokens(this.o.tokens, { sayHints: this.s.sayHints, mine: this.o.mine, markAll: this.s.markAll, t })}</div>
        <div class="p-pad-bottom"><p class="p-end">${t('p.end')}</p></div>
      </div>
      <div class="p-line" aria-hidden="true"></div>
      <div class="p-bar" role="toolbar" aria-label="${t('p.controls')}">
        <button type="button" class="p-btn p-play" data-p="play" aria-label="${t('p.start')}">${t('p.start')}</button>
        <div class="p-group">
          <button type="button" class="p-btn" data-p="slower" aria-label="${t('p.slower')}">−</button>
          <span class="p-readout" aria-live="off"><b class="p-wpm">${this.s.wpm}</b> <span class="p-unit">${t('p.unitTarget')}</span></span>
          <button type="button" class="p-btn" data-p="faster" aria-label="${t('p.faster')}">+</button>
        </div>
        <span class="p-pace" aria-live="polite"></span>
        <div class="p-extra" id="p-extra">
          <div class="p-group" role="radiogroup" aria-label="${t('p.mode')}">
            <button type="button" class="p-btn p-mode" data-p="mode-fixed" role="radio">${t('p.fixed')}</button>
            <button type="button" class="p-btn p-mode" data-p="mode-voice" role="radio" ${voiceOk ? '' : `disabled title="${t('p.voiceNeeds')}"`}>${t('p.voice')} <small>${t('p.beta')}</small></button>
          </div>
          <div class="p-group">
            <button type="button" class="p-btn" data-p="smaller" aria-label="${t('p.smaller')}">A−</button>
            <button type="button" class="p-btn" data-p="bigger" aria-label="${t('p.bigger')}">A+</button>
            <button type="button" class="p-btn" data-p="mirror" aria-pressed="${this.s.mirror}">${t('p.mirror')}</button>
            <button type="button" class="p-btn" data-p="restart" aria-label="${t('p.topLabel')}">${t('p.top')}</button>
          </div>
        </div>
        <button type="button" class="p-btn p-more" data-p="more" aria-expanded="false" aria-controls="p-extra">${t('p.more')}</button>
        <button type="button" class="p-btn p-exit" data-p="close">${t('p.exit')}</button>
        <p class="p-note" hidden></p>
      </div>`;
    this.root.hidden = false;
    document.body.classList.add('prompting');
    this.scroller = this.root.querySelector('.p-scroller')!;
    this.text = this.root.querySelector('.p-text')!;
    this.words = Array.from(this.text.querySelectorAll<HTMLElement>('.w'));
    this.follower = new Follower(wordTokens.map((t) => t.text));
    this.applyStyle();
    this.updateMode();
    this.root.addEventListener('click', this.onClick);
    this.root.addEventListener('pointermove', this.wake);
    document.addEventListener('keydown', this.keyHandler);
    this.scroller.addEventListener('wheel', this.onManualScroll, { passive: true });
    this.scroller.addEventListener('touchmove', this.onManualScroll, { passive: true });
    // Escape can close the prompter before the browser finishes entering fullscreen.
    this.root.requestFullscreen?.().then(() => {
      if (this.root.hidden && document.fullscreenElement === this.root) return document.exitFullscreen();
    }).catch(() => undefined);
    (this.root.querySelector('.p-play') as HTMLButtonElement).focus();
    this.wake();
    this.loop(performance.now());
  }

  close(): void {
    this.pause();
    cancelAnimationFrame(this.raf);
    document.removeEventListener('keydown', this.keyHandler);
    this.root.removeEventListener('click', this.onClick);
    this.root.removeEventListener('pointermove', this.wake);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined);
    this.root.hidden = true;
    this.root.innerHTML = '';
    document.body.classList.remove('prompting');
    this.o.onSettings(this.s);
    (this.lastFocus as HTMLElement | null)?.focus?.();
    this.o.onClose();
  }

  private applyStyle(): void {
    this.text.style.fontSize = `${this.s.fontSize}px`;
    const flip = `${this.s.mirror ? 'scaleX(-1)' : ''} ${this.s.mirrorV ? 'scaleY(-1)' : ''}`.trim();
    this.scroller.style.transform = flip || 'none';
    this.root.style.setProperty('--line', `${this.s.readingLine * 100}%`);
    this.root.querySelector('.p-wpm')!.textContent = String(this.s.wpm);
    this.root.querySelector('[data-p="mirror"]')!.setAttribute('aria-pressed', String(this.s.mirror));
    spaceHints(this.text);
  }

  private updateMode(): void {
    this.root.querySelectorAll<HTMLButtonElement>('.p-mode').forEach((b) => {
      const on = b.dataset.p === `mode-${this.s.mode}`;
      b.classList.toggle('on', on);
      b.setAttribute('aria-checked', String(on));
    });
    const note = this.root.querySelector<HTMLParagraphElement>('.p-note')!;
    if (this.s.mode === 'voice') {
      note.hidden = false;
      note.textContent = t('p.voiceNote');
    } else note.hidden = true;
    this.root.querySelector('.p-unit')!.textContent = this.s.mode === 'voice' ? t('p.unitTarget') : t('p.unitScroll');
  }

  private onClick = (e: Event) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-p]');
    if (!btn) { this.wake(); return; }
    switch (btn.dataset.p) {
      case 'play': this.playing ? this.pause() : this.play(); break;
      case 'mode-fixed': this.setMode('fixed'); break;
      case 'mode-voice': this.setMode('voice'); break;
      case 'slower': this.setWpm(this.s.wpm - 10); break;
      case 'faster': this.setWpm(this.s.wpm + 10); break;
      case 'smaller': this.s.fontSize = Math.max(24, this.s.fontSize - 4); this.applyStyle(); break;
      case 'bigger': this.s.fontSize = Math.min(120, this.s.fontSize + 4); this.applyStyle(); break;
      case 'mirror': this.s.mirror = !this.s.mirror; this.applyStyle(); break;
      case 'restart': this.restart(); break;
      case 'close': this.close(); break;
      case 'more': {
        const open = this.root.classList.toggle('more-open');
        btn.setAttribute('aria-expanded', String(open));
        break;
      }
    }
  };

  private onKey(e: KeyboardEvent): void {
    if (e.target instanceof HTMLInputElement) return;
    const k = e.key;
    if (k === ' ' || k === 'k') { e.preventDefault(); this.playing ? this.pause() : this.play(); }
    else if (k === 'Escape') { e.preventDefault(); this.close(); }
    else if (k === 'ArrowUp') { e.preventDefault(); this.setWpm(this.s.wpm + 10); }
    else if (k === 'ArrowDown') { e.preventDefault(); this.setWpm(this.s.wpm - 10); }
    else if (k === 'ArrowRight') { e.preventDefault(); this.nudge(5); }
    else if (k === 'ArrowLeft') { e.preventDefault(); this.nudge(-5); }
    else if (k === 'm' || k === 'M') { this.s.mirror = !this.s.mirror; this.applyStyle(); }
    else if (k === '+' || k === '=') { this.s.fontSize = Math.min(120, this.s.fontSize + 4); this.applyStyle(); }
    else if (k === '-') { this.s.fontSize = Math.max(24, this.s.fontSize - 4); this.applyStyle(); }
    else if (k === 'Home') { this.restart(); }
    this.wake();
  }

  private wake = () => {
    this.root.classList.remove('idle');
    clearTimeout(this.hideTimer);
    if (this.playing) this.hideTimer = window.setTimeout(() => this.root.classList.add('idle'), 2500);
  };

  private onManualScroll = () => {
    // Let people drag to a spot while paused; resync the pace index to it.
    if (this.playing && this.s.mode === 'fixed') return;
    const lineY = this.scroller.scrollTop + this.scroller.clientHeight * this.s.readingLine;
    const idx = this.words.findIndex((w) => w.offsetTop + w.offsetHeight > lineY);
    if (idx >= 0) {
      this.virtualIndex = idx;
      if (this.follower) this.follower.position = idx;
    }
  };

  private setMode(m: 'fixed' | 'voice'): void {
    const was = this.playing;
    this.pause();
    this.s.mode = m;
    this.updateMode();
    if (was) this.play();
  }

  private setWpm(v: number): void {
    this.s.wpm = Math.max(60, Math.min(260, Math.round(v / 5) * 5));
    this.applyStyle();
  }

  private nudge(words: number): void {
    this.virtualIndex = Math.max(0, Math.min(this.words.length - 1, this.virtualIndex + words));
    if (this.follower) this.follower.position = Math.round(this.virtualIndex);
  }

  private restart(): void {
    this.virtualIndex = 0;
    if (this.follower) this.follower.position = 0;
    this.pace.reset();
    this.words.forEach((w) => w.classList.remove('read', 'now'));
    this.scroller.scrollTop = 0;
  }

  play(): void {
    if (this.playing) return;
    this.playing = true;
    if(!this.countedPlay){track('play');this.countedPlay=true;}
    if(this.s.mode==='voice'&&!this.countedVoice){track('voice');this.countedVoice=true;}
    this.lastFrame = performance.now();
    const btn = this.root.querySelector<HTMLButtonElement>('.p-play')!;
    btn.textContent = t('p.pause');
    btn.setAttribute('aria-label', t('p.pause'));
    if (this.s.mode === 'voice') this.startVoice();
    this.wake();
  }

  pause(): void {
    if (!this.playing) return;
    this.playing = false;
    const btn = this.root.querySelector<HTMLButtonElement>('.p-play');
    if (btn) { btn.textContent = t('p.start'); btn.setAttribute('aria-label', t('p.start')); }
    this.stopVoice();
    this.root.classList.remove('idle');
  }

  private startVoice(): void {
    const Ctor = speechCtor();
    if (!Ctor) return;
    const r = new Ctor();
    r.lang = 'en-US';
    r.continuous = true;
    r.interimResults = true;
    r.maxAlternatives = 1;
    r.onresult = (e) => {
      let text = '';
      for (let i = Math.max(0, e.results.length - 3); i < e.results.length; i++) text += ' ' + e.results[i][0].transcript;
      const heard = text.trim().split(/\s+/);
      const before = this.follower!.position;
      const after = this.follower!.hear(heard);
      if (after > before) this.pace.add(after - before, performance.now());
    };
    r.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        this.showPace(t('p.micBlocked'), true);
        this.pause();
      }
    };
    // Chrome ends recognition after a silence; keep it going while playing.
    r.onend = () => { if (this.playing && this.recog === r) { try { r.start(); } catch { /* already started */ } } };
    this.recog = r;
    try { r.start(); } catch { /* ignore double start */ }
  }

  private stopVoice(): void {
    const r = this.recog;
    this.recog = null;
    if (r) { r.onend = null; try { r.abort(); } catch { /* not started */ } }
  }

  private showPace(text: string, warn = false): void {
    const el = this.root.querySelector<HTMLElement>('.p-pace');
    if (!el) return;
    if (el.textContent !== text) el.textContent = text;
    el.classList.toggle('warn', warn);
  }

  private loop = (now: number) => {
    this.raf = requestAnimationFrame(this.loop);
    if (!this.words.length) return;
    const dt = Math.min(0.1, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    if(this.playing&&!document.hidden&&!this.effective){
      this.activeTime+=dt;
      if(this.activeTime>=10){this.effective=true;track('effective');}
    }
    let target: number;
    if (this.s.mode === 'voice') {
      target = this.follower?.position ?? 0;
      const live = this.pace.wpm(now);
      if (this.playing) {
        if (live === null) this.showPace(t('p.listening'));
        else if (live > this.s.wpm + 15) this.showPace(t('p.slowDown', { wpm: live }), true);
        else this.showPace(t('p.wpm', { wpm: live }));
      }
    } else {
      if (this.playing) this.virtualIndex = Math.min(this.words.length - 1, this.virtualIndex + (this.s.wpm / 60) * dt);
      target = this.virtualIndex;
      if (this.playing) this.showPace('');
    }
    // Mark progress in voice mode.
    if (this.s.mode === 'voice') {
      const pos = Math.round(target);
      this.words.forEach((w, i) => {
        w.classList.toggle('read', i < pos);
        w.classList.toggle('now', i === pos);
      });
    }
    if (!this.playing && this.s.mode === 'fixed') return;
    const i = Math.min(this.words.length - 1, Math.floor(target));
    const frac = target - i;
    const a = this.words[i];
    const b = this.words[Math.min(this.words.length - 1, i + 1)];
    const y = a.offsetTop + (b.offsetTop - a.offsetTop) * frac;
    const want = y - this.scroller.clientHeight * this.s.readingLine;
    const cur = this.scroller.scrollTop;
    // Ease toward the target so line changes don't jump.
    this.scroller.scrollTop = cur + (want - cur) * Math.min(1, dt * 6);
    if (this.s.mode === 'fixed' && this.virtualIndex >= this.words.length - 1 && this.playing) this.pause();
  };
}
