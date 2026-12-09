/// <reference types="vite/client" />
import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  Braces,
  Check,
  Download,
  Focus,
  Globe2,
  Layers,
  Menu,
  Palette,
  ScanLine,
  ShieldCheck,
  SlidersHorizontal,
  SlidersVertical,
  Type,
  X,
} from "lucide-react";
import {
  defaults,
  tokens,
  matchShortcut,
  type Preferences,
} from "../../packages/accessibility-core";
import { Language, useWords, Controls } from "./ui";
import {
  AccessibilityWidget,
  PreferenceContext,
  usePreferenceSession,
  usePreferences,
  changeByShortcut,
} from "./accessibility";
import { ScrollTable, readableText } from "./reading";
import { Showcase } from "./showcase";
import { Scanner } from "./scanner";
import { Personalization } from "./adaptive";
import { GuidedDemo } from "./guided";
import "./tokens.css";
import "./styles.css";

const routes = [
  "home",
  "workspace",
  "lab",
  "scanner",
  "extension",
  "developers",
  "about",
] as const;
type Route = (typeof routes)[number];
const navNames: Record<Route, [string, string]> = {
  home: ["Home", "الرئيسية"],
  workspace: ["Workspace", "مساحة العمل"],
  lab: ["Lab", "المختبر"],
  scanner: ["Scanner", "الماسح"],
  extension: ["Extension", "الإضافة"],
  developers: ["Developers", "المطوّرون"],
  about: ["About & privacy", "عن بصيرة والخصوصية"],
};
const asset = (file: string) => `${import.meta.env.BASE_URL}assets/${file}`;
const download = (file: string) => `${import.meta.env.BASE_URL}${file}`;
const routeNow = (): Route =>
  routes.find((r) => r === location.hash.slice(1).split("/")[0]) ?? "home";
function Logo() {
  const t = useWords();
  return (
    <a
      className="logo"
      href="#home"
      aria-label={t("BASEERA | بصيرة — Home", "بصيرة | BASEERA — الرئيسية")}
    >
      <picture className="brand-mark">
        <source
          media="(forced-colors: active)"
          srcSet={asset("brand/baseera-mark-high-contrast.svg")}
        />
        <img
          src={asset("brand/baseera-mark.svg")}
          alt=""
          width="44"
          height="44"
        />
      </picture>
      <span className="brand-wordmark" aria-hidden="true">
        <span lang="en">BASEERA</span>
        <span lang="ar">بصيرة</span>
      </span>
    </a>
  );
}
function Arrow() {
  return <ArrowRight className="arrow" size={17} />;
}
function Link({
  route,
  children,
  primary = false,
}: {
  route: Route;
  children: ReactNode;
  primary?: boolean;
}) {
  return (
    <a href={`#${route}`} className={`button ${primary ? "primary" : ""}`}>
      {children}
      <Arrow />
    </a>
  );
}

function Landing({
  onPersonalize,
  onGuide,
}: {
  onPersonalize: () => void;
  onGuide: () => void;
}) {
  const t = useWords();
  const features = [
    [
      Type,
      t("Responsive text", "نص متجاوب"),
      t(
        "Find a comfortable text size, font and spacing.",
        "اضبط حجم النص والخط والمسافات بما يناسبك.",
      ),
      "workspace",
    ],
    [
      AudioLines,
      t("Voice reader", "قارئ صوتي"),
      t(
        "Listen to Arabic or English with voice and playback controls.",
        "استمع بالعربية أو الإنجليزية مع التحكم بالصوت والتشغيل.",
      ),
      "workspace",
    ],
    [
      Palette,
      t("Colors & contrast", "الألوان والتباين"),
      t(
        "Switch to palettes designed for different visual needs.",
        "بدّل بين لوحات مصممة لاحتياجات بصرية مختلفة.",
      ),
      "lab",
    ],
    [
      Focus,
      t("Reading and focus", "القراءة والتركيز"),
      t(
        "Read in a simpler layout and hide distracting images.",
        "اقرأ بتخطيط أبسط وأخفِ الصور المشتّتة.",
      ),
      "lab",
    ],
    [
      ScanLine,
      t("Accessibility scanner", "ماسح الوصول"),
      t(
        "Find actionable issues in a local axe-core audit.",
        "اكتشف مشكلات قابلة للإصلاح بفحص محلي عبر axe-core.",
      ),
      "scanner",
    ],
  ] as const;
  return (
    <>
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <SlidersVertical size={17} aria-hidden="true" />
            {t("Universal web accessibility", "إمكانية وصول شاملة للويب")}
          </div>
          <h1>
            {t("One Web.", "ويب واحد،")}
            <br />
            <em>{t("Everyone Included.", "تجربة تشمل الجميع.")}</em>
          </h1>
          <p>
            {t(
              "Read, listen, and browse on your terms. BASEERA brings practical accessibility tools to the web, your browser, and the products you build.",
              "اقرأ واستمع وتصفّح بالطريقة التي تناسبك. توفّر بصيرة أدوات إمكانية الوصول للويب ومتصفحك والمنتجات التي تطوّرها.",
            )}
          </p>
          <div className="actions">
            <Link route="workspace" primary>
              {t("Try BASEERA", "جرّب بصيرة")}
            </Link>
            <Link route="extension">
              {t("Install browser extension", "ثبّت إضافة المتصفح")}
            </Link>
          </div>
          <div className="hero-notes">
            <span>
              <Check size={15} />
              {t("Arabic & English", "العربية والإنجليزية")}
            </span>
            <span>
              <ShieldCheck size={16} />
              {t("Local-first", "تفضيلات محلية")}
            </span>
          </div>
        </div>
        <Showcase />
      </section>
      <section
        className="adaptive-entry info-card"
        aria-labelledby="adaptive-title"
      >
        <div>
          <h2 id="adaptive-title">
            {t("Make BASEERA yours", "اضبط بصيرة على طريقتك")}
          </h2>
          <p>
            {t(
              "Choose how you prefer to read and navigate, then preview recommended settings.",
              "اختر كيف تفضّل القراءة والتنقّل، ثم عاين الإعدادات المقترحة.",
            )}
          </p>
        </div>
        <div className="actions">
          <button className="button primary" onClick={onPersonalize}>
            {t("Personalize your experience", "خصّص تجربتك")}
          </button>
          <button className="button" onClick={onGuide}>
            {t("Start guided demo", "ابدأ العرض الموجّه")}
          </button>
        </div>
      </section>
      <section className="landing-section" aria-labelledby="features-title">
        <div className="section-title">
          <div>
            <div className="eyebrow">
              <Layers size={15} />
              {t("Accessibility tools", "أدوات الوصول")}
            </div>
            <h2 id="features-title">
              {t("Make the web work for you", "اجعل الويب ملائمًا لك")}
            </h2>
          </div>
          <Link route="workspace">
            {t("Explore accessibility tools", "استكشف أدوات الوصول")}
          </Link>
        </div>
        <ul className="features" role="list">
          {features.map(([Icon, title, description, route], index) => (
            <li
              key={route + title}
              className={index === 0 ? "feature-lead" : undefined}
            >
              <a className="feature" href={`#${route}`}>
                <span className="icon-tile">
                  <Icon size={21} aria-hidden="true" />
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>{description}</p>
                </div>
                <Arrow />
              </a>
            </li>
          ))}
        </ul>
      </section>
      <section
        className="landing-section workflow"
        aria-labelledby="workflow-title"
      >
        <div className="section-title">
          <h2 id="workflow-title">
            {t("How BASEERA works", "كيف تعمل بصيرة")}
          </h2>
          <Link route="lab">{t("Compare in the lab", "قارن في المختبر")}</Link>
        </div>
        <ol className="workflow-steps" role="list">
          {[
            [
              t("Choose your preferences", "اختر تفضيلاتك"),
              t(
                "Start with a profile or set your preferences one by one.",
                "ابدأ بملف جاهز أو اضبط تفضيلاتك واحدة تلو الأخرى.",
              ),
            ],
            [
              t("Customize your experience", "خصّص تجربتك"),
              t(
                "See text, contrast, and reading layout change in the preview.",
                "شاهد أثر تغيير النص والتباين ونمط القراءة في المعاينة.",
              ),
            ],
            [
              t("Apply supported settings", "طبّق الإعدادات المدعومة"),
              t(
                "Save your workspace preferences or use supported controls with the extension.",
                "احفظ تفضيلات مساحة العمل أو استخدم الأدوات المدعومة عبر الإضافة.",
              ),
            ],
          ].map(([title, description], index) => (
            <li key={title}>
              <span className="step-index" aria-hidden="true">
                {index + 1}
              </span>
              <div>
                <h3>{title}</h3>
                <p>{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <div className="two-col landing-section integrations">
        <section className="info-card">
          <span className="icon-tile">
            <Globe2 size={22} />
          </span>
          <h2>{t("Take BASEERA with you", "استخدم بصيرة أثناء التصفح")}</h2>
          <p>
            {t(
              "Apply reading preferences to your active tab with the Chromium extension.",
              "طبّق تفضيلات القراءة على علامة التبويب الحالية عبر إضافة Chromium.",
            )}
          </p>
          <Link route="extension">
            {t("Browser extension", "إضافة المتصفح")}
          </Link>
        </section>
        <section className="info-card">
          <span className="icon-tile">
            <Braces size={22} />
          </span>
          <h2>{t("Build accessibility in", "ادمج الوصول في تطبيقك")}</h2>
          <p>
            {t(
              "Use the same typed preference engine to build accessible interfaces of your own.",
              "استخدم محرك التفضيلات نفسه في بناء واجهاتك القابلة للوصول.",
            )}
          </p>
          <Link route="developers">{t("Explore the SDK", "استكشف SDK")}</Link>
        </section>
      </div>
    </>
  );
}

function Article({
  settings,
  label,
  articleRef,
}: {
  settings: Preferences;
  label: string;
  articleRef?: (node: HTMLElement | null) => void;
}) {
  const t = useWords();
  const id = useId();
  const [confirmed, setConfirmed] = useState(false);
  const [paragraph, setParagraph] = useState(0);
  return (
    <article
      ref={articleRef}
      className="preview-article"
      aria-label={label}
      style={tokens(settings) as CSSProperties}
      data-view={settings.view}
      data-palette={settings.palette}
      data-reduced={settings.reduced}
    >
      <nav
        className="sample-nav"
        aria-label={t("Article navigation", "تنقل المقال")}
      >
        <a
          href={`#${id}-visit`}
          onClick={(e) => {
            e.preventDefault();
            document.getElementById(id + "-visit")?.focus();
          }}
        >
          {t("Visit information", "معلومات الزيارة")}
        </a>
        <a
          href={`#${id}-form`}
          onClick={(e) => {
            e.preventDefault();
            document.getElementById(id + "-form")?.focus();
          }}
        >
          {t("Plan a visit", "خطّط لزيارة")}
        </a>
      </nav>
      {settings.readingGuide && (
        <div
          className="paragraph-guide"
          role="group"
          aria-label={t("Paragraph guide", "دليل الفقرات")}
          data-no-speech
        >
          <button
            type="button"
            className="sample-button"
            aria-disabled={paragraph === 0}
            onClick={() => setParagraph(0)}
          >
            {t("Previous paragraph", "الفقرة السابقة")}
          </button>
          <output aria-live="polite">
            {paragraph === 0
              ? t("Paragraph 1 of 2", "الفقرة ١ من ٢")
              : t("Paragraph 2 of 2", "الفقرة ٢ من ٢")}
          </output>
          <button
            type="button"
            className="sample-button"
            aria-disabled={paragraph === 1}
            onClick={() => setParagraph(1)}
          >
            {t("Next paragraph", "الفقرة التالية")}
          </button>
        </div>
      )}
      <div className="article-copy">
        <span className="sample-category">
          {t("Travel journal", "دليل السفر")}
        </span>
        <h3>{t("A morning in Muttrah", "صباح في مطرح")}</h3>
        <p
          className={
            settings.readingGuide && paragraph === 0
              ? "guided-paragraph"
              : undefined
          }
        >
          {t(
            "Follow the curve of the waterfront to discover white buildings, fishing boats and the alleyways of the old market.",
            "اتبع امتداد الواجهة البحرية لتكتشف المباني البيضاء وقوارب الصيد وأزقة السوق القديم.",
          )}
        </p>
      </div>
      <img
        className="article-image"
        width={680}
        height={688}
        loading="lazy"
        decoding="async"
        src={asset("muttrah.svg")}
        alt={t(
          "Illustration of a dhow, white buildings, a minaret and mountains along the Muttrah waterfront",
          "رسم لمركب شراعي ومبانٍ بيضاء ومئذنة وجبال على امتداد واجهة مطرح البحرية",
        )}
      />
      <div className="article-copy">
        <h4 id={id + "-visit"} tabIndex={-1}>
          {t("Visit information", "معلومات الزيارة")}
        </h4>
        <div className="sample-card">
          <BookOpen size={18} />
          <p
            className={
              settings.readingGuide && paragraph === 1
                ? "guided-paragraph"
                : undefined
            }
          >
            {t(
              "The corniche is mostly open-air. Allow extra time for crossings and check crowded areas before your visit.",
              "معظم الكورنيش مكشوف. خصّص وقتًا إضافيًا للعبور وتحقق من الازدحام قبل الزيارة.",
            )}
          </p>
        </div>
        <ScrollTable
          label={t("Scrollable stops table", "جدول المحطات القابل للتمرير")}
          hint={t(
            "Scroll the table to see all columns.",
            "مرّر الجدول أفقيًا لعرض جميع الأعمدة.",
          )}
        >
          <table>
            <caption>{t("Suggested stops", "محطات مقترحة")}</caption>
            <thead>
              <tr>
                <th scope="col">{t("Stop", "المحطة")}</th>
                <th scope="col">{t("Best time", "الوقت المناسب")}</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">{t("Corniche", "الكورنيش")}</th>
                <td>{t("Morning", "الصباح")}</td>
              </tr>
              <tr>
                <th scope="row">{t("Souq", "السوق")}</th>
                <td>{t("Evening", "المساء")}</td>
              </tr>
            </tbody>
          </table>
        </ScrollTable>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setConfirmed(true);
          }}
        >
          <label htmlFor={id + "-form"}>
            {t("Choose a preferred time", "اختر الوقت المفضّل")}
          </label>
          <select id={id + "-form"} onChange={() => setConfirmed(false)}>
            <option>{t("Morning", "الصباح")}</option>
            <option>{t("Evening", "المساء")}</option>
          </select>
          <button className="sample-button">
            {t("Confirm choice", "تأكيد الاختيار")}
          </button>
          <p role="status">
            {confirmed
              ? t(
                  "Choice confirmed for this demo.",
                  "أُكّد اختيارك في هذه المعاينة.",
                )
              : ""}
          </p>
        </form>
      </div>
    </article>
  );
}
function Workspace({
  lab = false,
  onPersonalize,
}: {
  lab?: boolean;
  onPersonalize: () => void;
}) {
  const t = useWords();
  const session = usePreferences();
  const { settings, change, save } = session;
  const [show, setShow] = useState(true);
  const panelButton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const preview = useRef<HTMLElement | null>(null);
  const voice = useRef<() => void>(() => {});
  const [pendingVoice, setPendingVoice] = useState(false);
  const content = () => readableText(preview.current);
  const toggle = () => {
    if (show && panel.current?.contains(document.activeElement))
      panelButton.current?.focus();
    setShow((s) => !s);
  };
  useEffect(() => {
    if (show && pendingVoice) {
      voice.current();
      setPendingVoice(false);
    }
  }, [show, pendingVoice]);
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      const action = matchShortcut(e, settings);
      if (!action || action === "Panel") return;
      e.preventDefault();
      if (action === "Voice") {
        if (show) voice.current();
        else {
          setShow(true);
          setPendingVoice(true);
        }
      } else changeByShortcut(action, session);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [settings, show]);
  return (
    <>
      <div className="page-heading">
        <div className="eyebrow">
          <SlidersHorizontal size={16} />
          {lab
            ? t("Compare experiences", "مقارنة التجارب")
            : t("Live controls", "تحكّم مباشر")}
        </div>
        <h1>
          {lab
            ? t("Accessibility lab", "مختبر إمكانية الوصول")
            : t("Accessibility workspace", "مساحة عمل إمكانية الوصول")}
        </h1>
        <p>
          {lab
            ? t(
                "Compare the original article and your customized version. Each panel has its own navigation and demo form.",
                "قارن المقال الأصلي مع نسختك المخصصة. لكل لوحة روابط تنقل ونموذج تجريبي مستقلان.",
              )
            : t(
                "Tune text, color and reading controls. See every change on the live article.",
                "اضبط النص والألوان والقراءة وشاهد كل تغيير مباشرة على المقال.",
              )}
        </p>
        <div className="actions workspace-actions">
          <button
            ref={panelButton}
            className="button"
            aria-expanded={show}
            aria-controls="preferences-panel"
            onClick={toggle}
          >
            <SlidersHorizontal size={16} />
            {show
              ? t("Hide controls", "إخفاء الأدوات")
              : t("Show controls", "عرض الأدوات")}
          </button>
          <button className="button" onClick={onPersonalize}>
            {t("Personalize your experience", "خصّص تجربتك")}
          </button>
        </div>
      </div>
      <div className={`workspace-grid ${!show ? "controls-hidden" : ""}`}>
        <div ref={panel} id="preferences-panel" hidden={!show}>
          {show && (
            <Controls
              settings={settings}
              onChange={change}
              onSave={save}
              content={content}
              source={() => preview.current}
              register={(fn) => {
                voice.current = fn;
              }}
            />
          )}
        </div>
        <div className={lab ? "lab-grid" : "preview-area"}>
          {lab && (
            <section aria-labelledby="original-title">
              <h2 className="preview-title" id="original-title">
                {t("Original", "الأصلي")}
              </h2>
              <Article
                label={t("Original article", "المقال الأصلي")}
                settings={defaults}
              />
            </section>
          )}
          <section aria-labelledby="custom-title">
            <h2 className="preview-title" id="custom-title">
              {lab
                ? t("Customized", "المخصص")
                : t("Live article preview", "معاينة المقال مباشرة")}{" "}
              <span className="badge">{settings.size}%</span>
            </h2>
            <Article
              label={t("Customized article", "المقال المخصص")}
              settings={settings}
              articleRef={(node) => {
                preview.current = node;
              }}
            />
          </section>
        </div>
      </div>
    </>
  );
}

function Resource({ route }: { route: "extension" | "developers" | "about" }) {
  const t = useWords();
  const heading = navNames[route];
  return (
    <div className="resource">
      <div className="page-heading">
        <div className="eyebrow">
          {route === "extension" ? (
            <Globe2 size={17} />
          ) : route === "developers" ? (
            <Braces size={17} />
          ) : (
            <ShieldCheck size={17} />
          )}{" "}
          BASEERA
        </div>
        <h1>{t(...heading)}</h1>
      </div>
      {route === "extension" ? (
        <>
          <section className="info-card">
            <h2>{t("BASEERA for Chromium", "بصيرة لمتصفحات Chromium")}</h2>
            <p>
              {t(
                "Use text, spacing, palettes, reading layouts and speech on the active tab. Chrome and Edge support local Manifest V3 installation.",
                "استخدم أدوات النص والمسافات والألوان والقراءة والصوت على علامة التبويب الحالية. يدعم Chrome وEdge تثبيت Manifest V3 محليًا.",
              )}
            </p>
            <a
              className="button primary"
              href={download("baseera-extension.zip")}
              download
            >
              <Download size={17} />
              {t("Download browser extension", "نزّل إضافة المتصفح")}
            </a>
          </section>
          <section className="info-card">
            <h2>{t("Local installation", "التثبيت المحلي")}</h2>
            <ol>
              <li>
                {t(
                  "Extract the downloaded ZIP archive.",
                  "فك ضغط الملف الذي نزّلته.",
                )}
              </li>
              <li>
                {t(
                  "Open chrome://extensions or edge://extensions and enable Developer mode.",
                  "افتح chrome://extensions أو edge://extensions وفعّل وضع المطوّر.",
                )}
              </li>
              <li>
                {t(
                  "Choose Load unpacked and select the folder containing manifest.json.",
                  "اختر تحميل إضافة غير مضغوطة وحدّد المجلد الذي يحتوي manifest.json.",
                )}
              </li>
              <li>
                {t(
                  "Open a regular website, then open BASEERA from the toolbar.",
                  "افتح موقعًا عاديًا ثم افتح بصيرة من شريط الأدوات.",
                )}
              </li>
            </ol>
          </section>
          <section className="info-card">
            <h2>
              {t(
                "Permissions and troubleshooting",
                "الصلاحيات واستكشاف الأعطال",
              )}
            </h2>
            <p>
              {t(
                "Opening the extension grants temporary access to the active site. Settings can be recalled while that grant remains valid. Speech uses voices the browser identifies as local.",
                "يمنح فتح الإضافة وصولًا مؤقتًا للموقع النشط. يمكن استعادة إعداداته ما دام الإذن ساريًا. يستخدم القارئ الأصوات التي يعرّفها المتصفح بأنها محلية.",
              )}
            </p>
            <p>
              {t(
                "Browser settings and store pages restrict injection. Some sites override layout. If speech does not start, check available system voices.",
                "تقيّد صفحات إعدادات المتصفح والمتجر استخدام الإضافة. قد تتغلب أنماط بعض المواقع على إعدادات التخطيط. إذا تعذر النطق فتحقق من أصوات النظام.",
              )}
            </p>
          </section>
        </>
      ) : route === "developers" ? (
        <>
          <section className="info-card">
            <h2>{t("Accessibility SDK", "حزمة تطوير إمكانية الوصول")}</h2>
            <p>
              {t(
                "Use the TypeScript source or the bundled ES module. Copy the core package locally, then import its public helpers.",
                "استخدم مصدر TypeScript أو وحدة ES المجمّعة. انسخ الحزمة محليًا ثم استورد واجهاتها العامة.",
              )}
            </p>
            <div className="actions">
              <a
                className="button primary"
                href={download("baseera-sdk.zip")}
                download
              >
                <Download size={17} />
                {t("Download SDK", "نزّل SDK")}
              </a>
              <a
                className="button"
                href={download(
                  t("sdk-example.html", "sdk-example.html?lang=ar"),
                )}
              >
                {t("Run SDK example", "شغّل مثال SDK")}
              </a>
            </div>
          </section>
          <section className="info-card">
            <h2>{t("Integrate in your page", "الدمج في صفحتك")}</h2>
            <pre dir="ltr">
              <code>{`import { applyPreferences, normalize, resetPreferences }\n  from './baseera.js';\n\nconst article = document.querySelector('article');\napplyPreferences(article, normalize({\n  size: 140, line: 1.8, palette: 'darkContrast'\n}));\n// In your CSS use var(--ba-size), var(--ba-bg), var(--ba-ink).\n// To restore the host styling:\nresetPreferences(article);`}</code>
            </pre>
          </section>
          <section className="info-card">
            <h2>{t("API reference", "مرجع الواجهات")}</h2>
            <dl>
              <dt>
                <code>normalize, defaults, profiles, tokens</code>
              </dt>
              <dd>
                {t(
                  "Validate inputs and supply reusable preference tokens and profiles.",
                  "تحقّق من الإعدادات واستخدم الرموز والملفات الجاهزة.",
                )}
              </dd>
              <dt>
                <code>applyPreferences, resetPreferences</code>
              </dt>
              <dd>
                {t(
                  "Apply or remove scoped CSS custom properties and view attributes.",
                  "طبّق أو أزل متغيرات CSS وسمات العرض ضمن عنصر محدد.",
                )}
              </dd>
              <dt>
                <code>createSpeech, pageText, matchShortcut</code>
              </dt>
              <dd>
                {t(
                  "Read supported content, synthesize speech and match configurable shortcuts.",
                  "استخرج المحتوى المدعوم، وشغّل النطق وطابق الاختصارات القابلة للتعديل.",
                )}
              </dd>
              <dt>
                <code>loadPreferences, savePreferences, audit</code>
              </dt>
              <dd>
                {t(
                  "Persist preferences with a Storage-compatible adapter and run the separate axe audit module.",
                  "احفظ التفضيلات عبر واجهة تخزين متوافقة وشغّل وحدة axe المنفصلة.",
                )}
              </dd>
            </dl>
          </section>
        </>
      ) : (
        <section className="info-card">
          <h2>{t("Purpose and privacy", "الهدف والخصوصية")}</h2>
          <p>
            {t(
              "BASEERA gives people choices in how they read and navigate content. The website stores saved display preferences and language in this browser. No account, analytics or medical data is needed. Pasted scanner HTML is processed locally.",
              "تتيح بصيرة خيارات متعددة لقراءة المحتوى والتنقل فيه. يخزّن الموقع تفضيلات العرض واللغة في هذا المتصفح. لا يحتاج إلى حساب أو تحليلات أو بيانات طبية. تُفحص الشيفرة الملصقة محليًا.",
            )}
          </p>
          <p>
            <a href={download("voice-diagnostics.html")}>
              {t("Open voice diagnostics", "افتح تشخيص الصوت")}
            </a>
          </p>
          <h2 id="accessibility-statement" tabIndex={-1}>
            {t("Accessibility statement", "بيان إمكانية الوصول")}
          </h2>
          <p>
            {t(
              "We use page landmarks, visible focus, labelled controls, text alternatives and reduced-motion support. Speech availability depends on the browser and OS. Automated scans cover selected checks. Manual NVDA, VoiceOver and TalkBack verification is documented for reviewers.",
              "نستخدم معالم الصفحات والتركيز المرئي وتسميات عناصر التحكم والبدائل النصية ودعم تقليل الحركة. يعتمد النطق على المتصفح والنظام. تغطي الفحوص الآلية قواعد محددة. تتوفر للمراجعين خطوات تحقق يدوي عبر NVDA وVoiceOver وTalkBack.",
            )}
          </p>
          <p>
            {t(
              "Color palettes adapt the presentation for different visual needs. They are preferences, never a medical correction.",
              "تُكيّف لوحات الألوان العرض لاحتياجات بصرية مختلفة، وهي تفضيلات للعرض وليست تصحيحًا طبيًا.",
            )}
          </p>
        </section>
      )}
    </div>
  );
}

function App() {
  const [route, setRoute] = useState(routeNow);
  const session = usePreferenceSession();
  const { settings } = session;
  const workspace = route === "workspace" || route === "lab";
  const [ar, setAr] = useState(() => {
    try {
      return localStorage.getItem("baseera.language") === "ar";
    } catch {
      return false;
    }
  });
  const [navOpen, setNavOpen] = useState(false);
  const [personalizing, setPersonalizing] = useState(false);
  const [guidedStep, setGuidedStep] = useState<number>();
  const launch = useRef<HTMLElement | null>(null);
  const openPersonalization = () => {
    launch.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    setPersonalizing(true);
  };
  const closePersonalization = () => {
    setPersonalizing(false);
    requestAnimationFrame(() => launch.current?.focus());
  };
  const main = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const t = (en: string, arabic: string) => (ar ? arabic : en);
  useEffect(() => {
    const focusDestination = () => {
      requestAnimationFrame(() => {
        if (location.hash === "#about/accessibility") {
          document.getElementById("accessibility-statement")?.focus();
          return;
        }
        main.current?.focus({ preventScroll: true });
      });
    };
    const update = () => {
      setRoute(routeNow());
      setNavOpen(false);
      window.scrollTo(0, 0);
      focusDestination();
    };
    if (location.hash === "#about/accessibility") focusDestination();
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  useEffect(() => {
    document.documentElement.lang = ar ? "ar" : "en";
    document.documentElement.dir = ar ? "rtl" : "ltr";
    document.title = `${navNames[route][ar ? 1 : 0]} | BASEERA`;
    try {
      localStorage.setItem("baseera.language", ar ? "ar" : "en");
    } catch {
      /* session only */
    }
  }, [ar, route]);
  return (
    <Language.Provider value={ar}>
      <PreferenceContext.Provider value={session}>
        <a
          href="#content"
          className="skip"
          onClick={(e) => {
            e.preventDefault();
            main.current?.focus();
          }}
        >
          {t("Skip to content", "انتقل إلى المحتوى")}
        </a>
        <header
          className="header"
          onKeyDown={(e) => {
            if (
              e.key === "Escape" &&
              !(e.target instanceof Element && e.target.closest("dialog")) &&
              navOpen &&
              menuButton.current?.getClientRects().length
            ) {
              setNavOpen(false);
              menuButton.current.focus();
            }
          }}
        >
          <div className="shell header-inner">
            <Logo />
            <div className="header-actions">
              <AccessibilityWidget
                main={main}
                workspace={workspace}
                route={route}
                ar={ar}
                toggleLanguage={() => setAr((value) => !value)}
              />
              <button className="button lang" onClick={() => setAr(!ar)}>
                <Globe2 size={17} aria-hidden="true" />
                <span lang={ar ? "en" : "ar"}>
                  {ar ? "English" : "العربية"}
                </span>
                <span className="sr-only">
                  {" "}
                  {t("Switch to Arabic", "التبديل إلى الإنجليزية")}
                </span>
              </button>
              <button
                ref={menuButton}
                className="button icon menu-button"
                aria-expanded={navOpen}
                aria-controls="main-nav"
                aria-label={
                  navOpen
                    ? t("Close navigation", "إغلاق التنقل")
                    : t("Open navigation", "فتح التنقل")
                }
                onClick={() => setNavOpen(!navOpen)}
              >
                {navOpen ? (
                  <X size={21} aria-hidden="true" />
                ) : (
                  <Menu size={21} aria-hidden="true" />
                )}
              </button>
            </div>
            <nav
              aria-label={t("Main navigation", "التنقل الرئيسي")}
              id="main-nav"
              className={navOpen ? "nav-open" : ""}
              onClick={(e) => {
                if (!(e.target instanceof Element) || !e.target.closest("a"))
                  return;
                setNavOpen(false);
                if (location.hash === e.target.closest("a")?.hash) {
                  window.scrollTo(0, 0);
                  main.current?.focus({ preventScroll: true });
                }
              }}
            >
              {routes.slice(0, 6).map((key) => (
                <a
                  key={key}
                  href={`#${key}`}
                  aria-current={route === key ? "page" : undefined}
                >
                  {key === "workspace"
                    ? t("Tools", "أدوات الوصول")
                    : key === "developers"
                      ? t("Developer SDK", "حزمة التطوير")
                      : t(...navNames[key])}
                </a>
              ))}
            </nav>
            <a className="button primary header-cta" href="#workspace">
              {t("Try the tools", "جرّب الأدوات")} <Arrow />
            </a>
          </div>
        </header>
        <main
          ref={main}
          id="content"
          tabIndex={-1}
          className={`shell main page-${route}${workspace || route === "home" ? "" : " page-adaptable"}`}
          style={tokens(settings) as CSSProperties}
          data-theme={settings.customColors ? "custom" : settings.palette}
          data-reading-view={settings.view}
          data-reduce-motion={settings.reduced}
        >
          {guidedStep !== undefined && (
            <GuidedDemo
              step={guidedStep}
              onChange={setGuidedStep}
              onExit={() => {
                setGuidedStep(undefined);
                requestAnimationFrame(() =>
                  document.getElementById("guided-target")?.focus(),
                );
              }}
              onPersonalize={openPersonalization}
            />
          )}
          <div id="guided-target" tabIndex={-1}>
            {route === "home" ? (
              <Landing
                onPersonalize={openPersonalization}
                onGuide={() => setGuidedStep(0)}
              />
            ) : route === "workspace" || route === "lab" ? (
              <Workspace
                key={route}
                lab={route === "lab"}
                onPersonalize={openPersonalization}
              />
            ) : route === "scanner" ? (
              <Scanner />
            ) : (
              <Resource route={route} />
            )}
          </div>
        </main>
        {personalizing && (
          <Personalization
            onClose={closePersonalization}
            renderSample={(settings, ref) => (
              <Article
                settings={settings}
                articleRef={ref}
                label={t(
                  "Recommended Muttrah preview",
                  "معاينة مطرح الموصى بها",
                )}
              />
            )}
          />
        )}
        <footer>
          <div className="shell footer-inner">
            <div className="footer-brand">
              <Logo />
              <p>
                {t(
                  "One Web. Everyone Included.",
                  "ويب واحد، تجربة تشمل الجميع.",
                )}
              </p>
              <p>
                <Globe2 size={16} aria-hidden="true" />{" "}
                {t(
                  "Available in English and Arabic",
                  "متاح بالعربية والإنجليزية",
                )}
              </p>
            </div>
            <nav
              className="footer-nav"
              aria-label={t("Footer navigation", "روابط التذييل")}
            >
              <div>
                <h2>{t("Explore", "استكشف")}</h2>
                <a href="#workspace">
                  {t("Accessibility tools", "أدوات الوصول")}
                </a>
                <a href="#lab">
                  {t("Accessibility lab", "مختبر إمكانية الوصول")}
                </a>
                <a href="#scanner">{t("Scanner", "الماسح")}</a>
              </div>
              <div>
                <h2>{t("Resources", "الموارد")}</h2>
                <a href="#extension">
                  {t("Browser extension", "إضافة المتصفح")}
                </a>
                <a href="#developers">
                  {t("Developer documentation", "وثائق المطوّرين")}
                </a>
                <a href="#about">
                  {t("About & privacy", "عن بصيرة والخصوصية")}
                </a>
                <a href="#about/accessibility">
                  {t("Accessibility statement", "بيان إمكانية الوصول")}
                </a>
              </div>
            </nav>
          </div>
        </footer>
      </PreferenceContext.Provider>
    </Language.Provider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
