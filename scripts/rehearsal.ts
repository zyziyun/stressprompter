import { drills } from "../src/core/data/rehearsal.ts";
import { makeT, type Locale } from "../src/core/i18n/index.ts";
export const lessons = {
  zh: [
    [
      "英文面试怎么回答「你解决过什么问题」",
      "用三句话说清困境、你的行动和结果。听一遍示例，再用自己的经历回答。",
      "第一句是面试官的问题。回答时先让对方听清客户等了多久。第二句从 I built 开始，把自己做的事讲具体。最后一句把 four hours 说完整，别把数字一带而过。",
      "把 three days 和 four hours 换成你能解释的真实结果。没有数字也可以说清谁的工作变轻松了。关掉稿子，试着只看三个关键词再答一次。",
    ],
    [
      "英文演讲开场怎么说，提问之后停多久",
      "试着用一个问题开场，把听众从每周五写报告的场景带到只用十分钟的变化。",
      "读完 hour 后停一个呼吸，给听众一点回答的时间。接着把 Last year 和 Today 分开读。即使听众没看幻灯片，也要让他们听出时间上的对比。",
      "换成你演讲中的一个具体变化。请听众背对屏幕听一遍，问他记住了哪两个时间点。如果只记住了结尾，就把第一句再缩短。",
    ],
    [
      "视频口播怎么读得自然，试试开窗和关窗的对比",
      "用同一部手机录两遍短视频开头，练习问句、画面切换和句尾停顿。",
      "开头直接问观众能不能听出区别。读到 open 时留一秒环境声，再关窗说下一句。把 closed 读清楚，镜头距离保持不变。",
      "最后一句的三个短语各占一拍。第二遍放松前两个 same，把重点留给 change。只听音轨，看看能否判断哪一刻关了窗。",
    ],
    [
      "非母语跟读练习，英语问句和陈述句的语调",
      "用四句文件交接对话练习句尾升降调，再把方法用到你正在学习的语言。",
      "第一句是确认，可以稍微上扬。第二句是回答，可以落下来。第四句虽然有问号，也可以自然下落。大写标出建议强调的词，箭头是练习提示，合成声音可能采用另一种读法。",
      "第二遍把重音从 SENT 移到 I，想象你在纠正「谁发的」。练别的语言时，粘贴目标语言的对话并选择对应声音。普通话先保留每个字的声调，别直接照搬英文箭头。",
    ],
  ],
  en: [
    [
      "How to answer a problem-solving interview question",
      "Give the problem, your own action and a result in three sentences. Listen to the question first.",
      "The first sentence belongs to the interviewer. Open your answer with the wait time. Let “I built” introduce your contribution. Give four hours as much space as three days.",
      "Replace both numbers with results you can explain. If you have no metric, describe whose work became easier. Try answering again with only three keywords in view.",
    ],
    [
      "How to open a presentation with a question",
      "Give the audience time to picture an extra hour before explaining how your team saved it.",
      "Take a breath after hour. Separate Last year from Today so listeners can hear the change without seeing your slides. Slow down on ten minutes.",
      "Use a real contrast from your talk. Ask a listener facing away from the screen which two times they remember. If only the ending sticks, shorten the setup.",
    ],
    [
      "How to record a conversational video voiceover",
      "Record the same opening twice to practice a question, a cut and a clean ending.",
      "Ask the question straight into the camera. Leave a second of room sound after open. Close the window before the next line. Keep your distance from the microphone constant.",
      "Give each phrase in the last line one beat. On take two, lighten both uses of same and land on change. Listen without the picture. Can you hear when the window closed?",
    ],
    [
      "Second-language shadowing for English intonation",
      "Practice a rising check, a falling answer and a question that can end low.",
      "Try a small rise for the first question, then settle on the reply. The final question can fall too. Capitals suggest focus. Arrows are coaching cues. A synthetic voice may choose another contour.",
      "Shift the focus from SENT to I to correct who sent it. To practice another language, paste a dialogue and select its voice. Preserve lexical tones in Mandarin rather than copying these English arrows.",
    ],
  ],
  fr: [
    [
      "Entretien en anglais, raconter un problème résolu",
      "Présentez le problème, votre action et le résultat en trois phrases.",
      "La première phrase est la question du recruteur. Commencez par le délai. Faites entendre votre rôle sur I built. Accordez autant de temps à four hours qu’à three days.",
      "Utilisez vos propres chiffres ou expliquez qui a gagné du temps. Recommencez avec trois mots clés sous les yeux.",
    ],
    [
      "Commencer une présentation en anglais par une question",
      "Laissez au public le temps d’imaginer une heure de plus avant de raconter le changement.",
      "Respirez après hour. Séparez Last year de Today pour marquer le contraste sans diapositive. Ralentissez sur ten minutes.",
      "Choisissez un exemple vécu. Demandez à quelqu’un de tourner le dos à l’écran et de citer les deux durées. Raccourcissez le début si nécessaire.",
    ],
    [
      "Enregistrer une voix off naturelle en anglais",
      "Filmez deux prises pour travailler la question, la coupe et la chute.",
      "Posez la question face caméra. Après open, gardez une seconde de son ambiant. Fermez la fenêtre avant la suite sans déplacer le micro.",
      "Donnez un temps à chaque groupe final. À la deuxième prise, allégez les deux same et insistez sur change. Écoutez sans regarder. Quand la fenêtre se ferme-t-elle ?",
    ],
    [
      "Travailler l’intonation en anglais par imitation",
      "Comparez une demande de confirmation, une réponse et une question ouverte.",
      "Montez légèrement à la première question et descendez à la réponse. La dernière question peut aussi descendre. Les majuscules et les flèches proposent une lecture. La voix de synthèse peut varier.",
      "Déplacez l’accent de SENT à I pour préciser qui a fait l’envoi. Pour une autre langue, collez votre dialogue et choisissez sa voix. En mandarin, préservez les tons de chaque syllabe.",
    ],
  ],
  es: [
    [
      "Cómo contar un problema resuelto en una entrevista en inglés",
      "Explica el problema, tu acción y el resultado en tres frases.",
      "La primera frase es del entrevistador. Empieza por la espera del cliente. Destaca tu aportación al decir I built. Dedica el mismo tiempo a four hours que a three days.",
      "Usa cifras reales o explica a quién le facilitaste el trabajo. Repite la respuesta con solo tres palabras clave a la vista.",
    ],
    [
      "Cómo abrir una presentación en inglés con una pregunta",
      "Deja que el público imagine una hora extra antes de contar qué cambió.",
      "Respira después de hour. Separa Last year de Today para que se entienda el contraste sin diapositivas. Baja el ritmo al decir ten minutes.",
      "Busca un cambio real en tu charla. Pide a alguien que escuche de espaldas y repita los dos tiempos. Acorta el inicio si solo recuerda el final.",
    ],
    [
      "Cómo grabar una voz en off natural en inglés",
      "Graba dos tomas para practicar la pregunta, el corte y el cierre.",
      "Pregunta mirando a cámara. Deja un segundo de sonido ambiente tras open. Cierra la ventana antes de continuar sin cambiar la distancia al micrófono.",
      "Da un pulso a cada grupo final. En la segunda toma suaviza los dos same y destaca change. Escucha sin mirar. ¿Cuándo se cerró la ventana?",
    ],
    [
      "Practicar la entonación en inglés por imitación",
      "Compara una confirmación, una respuesta y una pregunta abierta.",
      "Prueba una subida suave al preguntar y una bajada al responder. La última pregunta también puede bajar. Las mayúsculas y las flechas sugieren una lectura. La voz sintética puede variar.",
      "Cambia el énfasis de SENT a I para aclarar quién hizo el envío. Para otro idioma pega tu diálogo y elige su voz. En mandarín conserva los tonos propios de cada sílaba.",
    ],
  ],
};
export function lesson(l: Locale, i: number, L: (p: string) => string) {
  const d = drills[i],
    [title, desc, how, again] = lessons[l][i],
    t = makeT(l);
  const [a, b, c] = {
    en: ["Listen for", "Try it yourself", "Practice in the teleprompter"],
    zh: ["听的时候注意什么", "换你来读", "带着这段稿子练习"],
    fr: ["À écouter", "À vous de lire", "Répéter avec le prompteur"],
    es: ["En qué fijarte", "Tu turno", "Practicar con el teleprompter"],
  }[l];
  return `<article class="guide"><h1>${title}</h1><p>${desc}</p><blockquote lang="en" id="demo-line" data-cue="${d.cue}">${d.text}</blockquote><button class="cta" data-listen>▶ ${t("studio.listen")}</button><h2>${a}</h2><p lang="en"><strong>${d.cue.split("|").join("<br>")}</strong></p><p>${how}</p><h2>${b}</h2><p>${again}</p><a class="cta" href="${L("/")}?lesson=${d.id}">${c}</a></article>`;
}
