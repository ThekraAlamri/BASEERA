const $ = (id) => document.getElementById(id);
const synth = globalThis.speechSynthesis;
const supported = Boolean(synth && globalThis.SpeechSynthesisUtterance);
const sample = {
  en: "Welcome to Muttrah. Follow the waterfront past the white buildings, then explore the lanes of the old market.",
  ar: "مرحبًا بك في مطرح. اتبع الواجهة البحرية مرورًا بالمباني البيضاء، ثم استكشف أزقّة السوق القديم.",
};
const languageOf = (code) => code.split(/[-_]/)[0].toLowerCase();
let voices = [];
let current;
function record(value) {
  const entry = document.createElement("li");
  entry.textContent = value;
  $("events").prepend(entry);
  if ($("events").children.length > 50) $("events").lastElementChild.remove();
}
function controls(state) {
  $("play").disabled = !supported || !$("voice").value || Boolean(current);
  $("pause").disabled = state !== "start" && state !== "resume";
  $("resume").disabled = state !== "pause";
  $("stop").disabled = !current;
}
function refresh() {
  const previous = $("voice").value;
  const language = $("language").value;
  voices = synth?.getVoices() ?? [];
  const labels = voices.map((voice) => {
    const li = document.createElement("li");
    li.textContent = [
      voice.name,
      voice.lang,
      voice.localService === true
        ? "local · محلي"
        : voice.localService === false
          ? "remote · شبكي"
          : "unknown · غير محدد",
    ].join(" — ");
    return li;
  });
  const eligible = voices.filter(
    (v) => v.localService === true && languageOf(v.lang) === language,
  );
  $("inventory").replaceChildren(...labels);
  $("voice").replaceChildren(
    ...eligible.map(
      (v) => new Option(v.name + " (" + v.lang + ")", v.voiceURI),
    ),
  );
  if (eligible.some((v) => v.voiceURI === previous))
    $("voice").value = previous;
  $("sample").lang = language;
  $("sample").dir = language === "ar" ? "rtl" : "ltr";
  $("sample").textContent = sample[language];
  $("capability").textContent = supported
    ? `Speech synthesis available. Voices: ${voices.length}. Local in selected language: ${eligible.length}. النطق متاح · الأصوات المحلية في اللغة المختارة: ${eligible.length}.`
    : "Speech synthesis is unavailable. محرّك النطق غير متاح.";
  controls(current ? "waiting" : undefined);
}
$("play").onclick = () => {
  const voice = voices.find(
    (v) => v.localService === true && v.voiceURI === $("voice").value,
  );
  if (!voice || current) return;
  const utterance = new SpeechSynthesisUtterance(sample[$("language").value]);
  current = utterance;
  utterance.voice = voice;
  utterance.lang = voice.lang;
  utterance.rate = Math.max(0.5, Math.min(2, Number($("rate").value) || 1));
  utterance.volume = Math.max(0, Math.min(1, Number($("volume").value)));
  $("selected").textContent =
    `Selected · المحدد: ${voice.name} / ${voice.lang}; rate ${utterance.rate}; volume ${utterance.volume}`;
  for (const type of ["start", "end", "pause", "resume", "error"]) {
    utterance.addEventListener(type, (event) => {
      if (current !== utterance) return;
      if (type === "end" || type === "error") current = undefined;
      record(type === "error" ? `error: ${event.error}` : type);
      controls(type);
    });
  }
  controls("waiting");
  record("play requested · طُلب التشغيل");
  try {
    synth.speak(utterance);
  } catch {
    current = undefined;
    controls();
    record("error: speak threw an exception");
  }
};
$("pause").onclick = () => synth.pause();
$("resume").onclick = () => synth.resume();
$("stop").onclick = () => {
  if (!current) return;
  record("stop requested · طُلب الإيقاف");
  synth.cancel();
  // Some engines emit no cancellation event.
  if (current) {
    current = undefined;
    controls();
  }
};
$("language").onchange = refresh;
synth?.addEventListener("voiceschanged", refresh);
window.addEventListener("pagehide", () => {
  if (current) synth.cancel();
});
refresh();
