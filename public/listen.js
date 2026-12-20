// Only explicitly local device voices may receive script text.
(() => {
  const open = document.querySelector("[data-listen]");
  if (!open) return;
  const lang = document.documentElement.lang.slice(0, 2);
  const [
    title,
    voice,
    play,
    stop,
    slow,
    prev,
    next,
    all,
    close,
    fail,
    hint,
    empty,
    again,
  ] = {
    en: [
      "Listen first",
      "Device voice",
      "Play line",
      "Stop",
      "Slow",
      "Previous",
      "Next",
      "Play all",
      "Close",
      "No compatible local voice. Install a voice for this language or try another browser.",
      "Listen to the ending, then echo it. Synthetic speech is one possible reading. Arrows suggest a contour, not measured pitch.",
      "Paste a script or choose a sample first.",
      "Replay",
    ],
    zh: [
      "先听一遍",
      "本机声音",
      "听这句",
      "停止",
      "慢速",
      "上一句",
      "下一句",
      "听全文",
      "关闭",
      "没有可用的本机声音。请安装对应语言的语音包，或换一个浏览器。",
      "先听句尾怎么升降，再跟读。合成语音只是一种读法，箭头是练习建议，不是实测音高。",
      "请先粘贴文稿或选择示例。",
      "再听一次",
    ],
    es: [
      "Escucha primero",
      "Voz local",
      "Oír frase",
      "Parar",
      "Lento",
      "Anterior",
      "Siguiente",
      "Oír todo",
      "Cerrar",
      "Instala una voz local para este idioma o cambia de navegador.",
      "Escucha el final e imítalo. La voz sintética es un ejemplo. Las flechas son sugerencias, no mediciones.",
      "Pega un texto o elige un ejemplo.",
      "Repetir",
    ],
    fr: [
      "Écouter",
      "Voix locale",
      "Écouter la phrase",
      "Arrêter",
      "Lent",
      "Précédente",
      "Suivante",
      "Tout écouter",
      "Fermer",
      "Installez une voix locale pour cette langue ou changez de navigateur.",
      "Écoutez la fin puis répétez. La voix de synthèse est un exemple. Les flèches sont des conseils, pas des mesures.",
      "Collez un texte ou choisissez un exemple.",
      "Réécouter",
    ],
  }[lang];
  const dialog = document.createElement("dialog");
  dialog.id = "listen-dialog";
  dialog.setAttribute("aria-labelledby", "listen-heading");
  dialog.innerHTML = `<style>
 #listen-dialog{box-sizing:border-box;width:min(510px,94vw);max-height:90dvh;margin:auto;background:#10232a;color:#f4faf8;padding:clamp(16px,4vw,28px);border:1px solid #466166;border-radius:20px;text-align:left;box-shadow:0 22px 90px #0005;font:15px/1.55 system-ui}
 #listen-dialog::backdrop{background:#031016a8}
 #listen-dialog .lr{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:space-between}
 #listen-dialog button,#listen-dialog select{font:inherit;cursor:pointer;border:1px solid #49636a;color:inherit;background:#1c343c;border-radius:12px;padding:8px 12px;min-height:44px}
 #listen-dialog button:disabled{opacity:.44;cursor:default}
 #listen-dialog select{width:100%;margin:4px 0 14px}
 #listen-dialog [data-play]{background:#99f1c0;color:#12372a;font-weight:650;flex:1}
 #listen-dialog [data-line]{background:#081a20;border-radius:14px;margin:12px 0;padding:18px;font:500 21px/1.55 system-ui;max-height:26dvh;overflow:auto;overflow-wrap:anywhere;color:#fff}
 #listen-dialog small,#listen-dialog label{font:14px/1.5 system-ui;color:#bfd2d4;display:block;margin:12px 0}
 #listen-dialog [data-error]{color:#ffcf96}
 </style>
 <div class="lr"><strong id="listen-heading">${title}</strong><button aria-label="${close}" data-close>×</button></div>
 <label>${voice}<select></select></label>
 <div class="lr"><button data-prev>‹ ${prev}</button><span data-number></span><button data-next>${next} ›</button></div>
 <p data-line aria-live="polite"></p>
 <div data-cue lang="en" style="color:#99f1c0;margin-bottom:12px"></div>
 <div class="lr"><button data-play></button><button data-all>${all}</button><label><input type="checkbox"> ${slow} · 0.75×</label></div>
 <div data-error role="status"></div><small>${hint}</small>`;
  document.body.append(dialog);
  const q = (s) => dialog.querySelector(s),
    synth = window.speechSynthesis,
    select = q("select"),
    error = q("[data-error]"),
    action = q("[data-play]");
  let voices = [],
    lines = [],
    index = 0,
    token = 0,
    current = null,
    last = "",
    preferred = "",
    manual = false;
  const detect = (text) =>
    /[ぁ-ヿ]/u.test(text)
      ? "ja"
      : /[가-힣]/u.test(text)
        ? "ko"
        : /\p{Script=Han}/u.test(text)
          ? "zh"
          : /\p{Script=Arabic}/u.test(text)
            ? "ar"
            : /\p{Script=Cyrillic}/u.test(text)
              ? "ru"
              : /\p{Script=Devanagari}/u.test(text)
                ? "hi"
                : /[¿¡ñ]|\b(hola|gracias|estoy|para|buenos|cómo)\b/i.test(text)
                  ? "es"
                  : /\b(bonjour|merci|vous|nous|je|avec|une)\b/i.test(text)
                    ? "fr"
                    : "en";
  const inputCue = () =>
    document.querySelector("#script-input")?.dataset.cue || "";
  function render() {
    const line = lines[index] || "";
    q("[data-number]").textContent = lines.length
      ? index + 1 + " / " + lines.length
      : "—";
    q("[data-cue]").textContent =
      (document.querySelector("#demo-line")?.dataset.cue || inputCue()).split(
        "|",
      )[index] || "";
    q("[data-line]").textContent = line || empty;
    q("[data-line]").lang = voices[select.value]?.lang || preferred;
    q("[data-prev]").disabled = !index;
    q("[data-next]").disabled = index + 1 >= lines.length;
    action.textContent = current
      ? "■ " + stop
      : "▶ " + (last === line ? again : play);
    action.disabled = !current && (!line || !voices[select.value]);
    q("[data-all]").disabled = action.disabled || !!current;
    error.textContent = line && !voices[select.value] ? fail : "";
  }
  function update() {
    if (!dialog.open) return;
    const prior = voices[select.value]?.voiceURI;
    voices = (synth?.getVoices() || [])
      .filter((v) => v.localService)
      .sort((a, b) => a.lang.localeCompare(b.lang));
    select.replaceChildren(
      ...voices.map((v, i) => new Option(v.lang + " · " + v.name, i)),
    );
    const found = voices.findIndex((v) => v.voiceURI === prior);
    const match = (v) => v.lang.split(/[-_]/)[0] === preferred;
    const choices = [
      found,
      voices.findIndex((v) => match(v) && v.default),
      voices.findIndex(
        (v) => match(v) && /Samantha|Tingting|Thomas|Mónica/i.test(v.name),
      ),
      voices.findIndex((v) => match(v) && v.lang === "en-US"),
      voices.findIndex(match),
    ];
    select.selectedIndex = choices.find((i) => i >= 0) ?? -1;
    render();
  }
  function cancel() {
    token++;
    if (current) {
      current = null;
      synth.cancel();
    }
  }
  function read(continuous) {
    cancel();
    if (continuous) index = 0;
    const id = token;
    function say() {
      const v = voices[select.value];
      if (!v || !lines[index]) return;
      const u = new SpeechSynthesisUtterance(lines[index]);
      current = u;
      u.voice = v;
      u.lang = v.lang;
      u.rate = q("input").checked ? 0.75 : 1;
      u.onstart = () => {
        if (id === token) window.spCount?.("listen", true);
      };
      u.onend = () => {
        if (id !== token) return;
        current = null;
        last = lines[index];
        if (continuous && index + 1 < lines.length) {
          index++;
          say();
        } else render();
      };
      u.onerror = () => {
        if (id === token) {
          current = null;
          render();
          error.textContent = fail;
        }
      };
      render();
      try {
        synth.speak(u);
      } catch {
        u.onerror();
      }
    }
    say();
  }
  action.onclick = () => {
    if (current) {
      cancel();
      render();
    } else read(false);
  };
  q("[data-all]").onclick = () => read(true);
  for (const [btn, n] of [
    ["prev", -1],
    ["next", 1],
  ])
    q("[data-" + btn + "]").onclick = () => {
      cancel();
      index += n;
      render();
    };
  select.onchange = () => {
    cancel();
    manual = true;
    render();
  };
  q("input").onchange = () => {
    cancel();
    render();
  };
  q("[data-close]").onclick = () => dialog.close();
  dialog.onclose = () => {
    cancel();
    lines = [];
    last = "";
    q("[data-line]").textContent = "";
  };
  dialog.addEventListener("keydown", (e) => e.stopPropagation());
  window.addEventListener("pagehide", () => {
    cancel();
    dialog.close();
  });
  synth?.addEventListener("voiceschanged", update);
  open.onclick = () => {
    const input = document.querySelector("#script-input");
    const text = (
      input?.value ??
      document.querySelector("#demo-line")?.textContent ??
      ""
    ).trim();
    const detected = detect(text);
    if (detected !== preferred || !manual) {
      manual = false;
      select.selectedIndex = -1;
    }
    preferred = detected;
    const parts = Intl.Segmenter
      ? Array.from(
          new Intl.Segmenter(preferred, { granularity: "sentence" }).segment(
            text,
          ),
          (s) => s.segment,
        )
      : text.split(/(?<=[.!?。！？])\s*/u);
    lines = parts
      .flatMap((s) => s.trim().split(/\n+/))
      .flatMap((s) => s.match(/.{1,180}(?:\s+|$)|.{1,180}/gu) || [])
      .map((s) => s.trim())
      .filter(Boolean);
    index = 0;
    last = "";
    dialog.showModal();
    update();
  };
})();
