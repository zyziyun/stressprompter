// Keeps a place in the script from a stream of recognized speech.
// Pure logic so it can be unit tested without a microphone.

export function normalizeWord(w: string): string {
  return w.toLowerCase().replace(/’/g, "'").replace(/[^a-z0-9']/g, '');
}

function similar(a: string, b: string): boolean {
  if (!a || !b) return false;
  if (a === b) return true;
  // Recognizers drop endings and apostrophes: "deploys" vs "deploy", "its" vs "it's".
  const x = a.replace(/'/g, '');
  const y = b.replace(/'/g, '');
  if (x === y) return true;
  const short = x.length < y.length ? x : y;
  const long = x.length < y.length ? y : x;
  if (short.length >= 4 && long.startsWith(short.slice(0, Math.max(4, short.length - 1)))) return true;
  return false;
}

export class Follower {
  readonly words: string[];
  position = 0; // index of the next word to be read
  private lookahead: number;
  constructor(scriptWords: string[], lookahead = 40) {
    this.words = scriptWords.map(normalizeWord);
    this.lookahead = lookahead;
  }

  /**
   * Feed the latest words heard (most recent last). Returns the new position.
   * The position only moves forward, and only on a confident match.
   */
  hear(heard: string[]): number {
    const tail = heard.map(normalizeWord).filter(Boolean).slice(-6);
    if (tail.length === 0) return this.position;
    let best = -1;
    let bestScore = 0;
    const from = Math.max(0, this.position - 2);
    const to = Math.min(this.words.length - 1, this.position + this.lookahead);
    for (let p = from; p <= to; p++) {
      // Align the end of what was heard with script word p.
      let score = 0;
      let j = tail.length - 1;
      let q = p;
      let misses = 0;
      while (j >= 0 && q >= 0 && misses <= 2) {
        if (similar(tail[j], this.words[q])) { score += this.words[q].length >= 6 ? 1.5 : 1; j--; q--; continue; }
        // The miss on the last heard word must not anchor the match.
        if (j === tail.length - 1 && q === p) break;
        misses++;
        if (j > 0 && similar(tail[j - 1], this.words[q])) j--; // extra word heard
        else if (q > 0 && similar(tail[j], this.words[q - 1])) q--; // script word skipped
        else { j--; q--; } // word misheard
      }
      // Prefer matches near the current place.
      const distance = Math.abs(p - this.position);
      const adjusted = score - distance * 0.02;
      if (adjusted > bestScore) { bestScore = adjusted; best = p; }
    }
    const confident = bestScore >= 2 || (bestScore >= 1.4 && best - this.position <= 3);
    if (best >= 0 && confident && best + 1 > this.position) this.position = best + 1;
    return this.position;
  }
}

/** Rolling words-per-minute from timestamps of words read. */
export class PaceMeter {
  private stamps: number[] = [];
  private windowMs: number;
  constructor(windowMs = 20000) { this.windowMs = windowMs; }
  add(count: number, now: number): void {
    for (let i = 0; i < count; i++) this.stamps.push(now);
    this.prune(now);
  }
  private prune(now: number): void {
    while (this.stamps.length && now - this.stamps[0] > this.windowMs) this.stamps.shift();
  }
  wpm(now: number): number | null {
    this.prune(now);
    if (this.stamps.length < 5) return null;
    const span = Math.max(now - this.stamps[0], 4000);
    return Math.round((this.stamps.length / span) * 60000);
  }
  reset(): void { this.stamps = []; }
}

export function formatDuration(words: number, wpm: number): string {
  const secs = Math.round((words / Math.max(wpm, 1)) * 60);
  const m = Math.floor(secs / 60);
  const s = String(secs % 60).padStart(2, '0');
  return `${m}:${s}`;
}
