import { applyPreferences, normalize, resetPreferences } from "./baseera.js";
const get = (id) => document.getElementById(id);
const article = get("preview");
const strings = {
  heading: ["BASEERA SDK example", "مثال حزمة تطوير بصيرة"],
  intro: [
    "Use the controls to apply and reset settings on the article.",
    "طبّق إعدادات الوصول على المقال ثم استعد تنسيقه الأصلي.",
  ],
  apply: [
    "Apply accessible palette and larger text",
    "طبّق لوحة وصول ونصًا أكبر",
  ],
  reset: ["Reset", "استعد تنسيق الموقع"],
  sample: ["Explore Muttrah", "استكشف مطرح"],
  description: [
    "Walk along the waterfront, explore the market, or learn about the city’s historic harbor.",
    "تجوّل على الواجهة البحرية واستكشف السوق وتعرّف على الميناء التاريخي.",
  ],
  back: ["Back to Developer Hub", "العودة إلى مركز المطوّرين"],
};
let ar = new URLSearchParams(location.search).get("lang") === "ar";
let state = "";
function render() {
  document.documentElement.lang = ar ? "ar" : "en";
  document.documentElement.dir = ar ? "rtl" : "ltr";
  document.title = strings.heading[+ar];
  for (const [id, text] of Object.entries(strings))
    get(id).textContent = text[+ar];
  get("locale").lang = ar ? "en" : "ar";
  get("locale").textContent = ar ? "English" : "العربية";
  get("state").textContent =
    state === "on"
      ? ar
        ? "طُبّقت تفضيلات بصيرة."
        : "BASEERA preferences applied."
      : state === "off"
        ? ar
          ? "استُعيد تنسيق الموقع الأصلي."
          : "Original host appearance restored."
        : "";
}
get("locale").onclick = () => {
  ar = !ar;
  render();
};
get("apply").onclick = () => {
  applyPreferences(article, normalize({ size: 160, palette: "darkContrast" }));
  state = "on";
  render();
};
get("reset").onclick = () => {
  resetPreferences(article);
  state = "off";
  render();
};
render();
