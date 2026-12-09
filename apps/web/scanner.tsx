import { useEffect, useRef, useState } from "react";
import { Download, ScanLine, FileCode, ShieldCheck } from "lucide-react";
import { type AuditReport } from "../../packages/accessibility-core/audit-options";
import { arabicRule, arabicSeverity } from "./audit-localization";
import { useWords } from "./ui";
const sample =
  '<!doctype html><html lang="en"><head><title>Sample audit</title></head><body><main><h1>Community garden</h1><h3>Contact us</h3><img src="missing.png"><input type="text"><button></button><a href="#example"></a><p style="color:#bbb;background:#fff">Low contrast paragraph</p><span aria-hidden="sometimes">Invalid ARIA example</span></main></body></html>';

export function Scanner() {
  const t = useWords();
  const [html, setHtml] = useState(sample);
  const [status, setStatus] = useState<
    "idle" | "running" | "done" | "error" | "cancelled"
  >("idle");
  const [report, setReport] = useState<AuditReport>();
  const frame = useRef<HTMLIFrameElement>(null);
  const pending = useRef<AbortController | undefined>(undefined);
  useEffect(() => () => pending.current?.abort(), []);
  function changeSource(next: string) {
    pending.current?.abort();
    setHtml(next);
    setReport(undefined);
    setStatus("idle");
  }
  async function scan() {
    if (!html.trim() || status === "running") return;
    const controller = new AbortController();
    pending.current = controller;
    setStatus("running");
    setReport(undefined);
    try {
      const { auditFrame } = await import("./audit-frame");
      if (controller.signal.aborted) return;
      const node = frame.current;
      if (!node) throw Error("Preview unavailable");
      const found = await auditFrame(node, html, controller.signal);
      if (controller.signal.aborted) return;
      setReport(found);
      setStatus("done");
    } catch {
      if (!controller.signal.aborted) setStatus("error");
    } finally {
      if (pending.current === controller) pending.current = undefined;
    }
  }
  function download() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "baseera-audit.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 500);
  }
  return (
    <>
      <div className="page-heading">
        <div className="eyebrow">
          <ScanLine size={16} />
          {t("Accessibility audit", "تدقيق إمكانية الوصول")}
        </div>
        <h1>{t("Accessibility scanner", "ماسح إمكانية الوصول")}</h1>
        <p>
          {t(
            "Run axe-core checks on the built-in example or paste HTML you are authorized to test.",
            "شغّل فحوص axe-core على المثال المدمج أو الصق HTML مصرحًا لك بفحصه.",
          )}
        </p>
      </div>
      <div className="scanner-grid">
        <section className="info-card">
          <h2>
            <FileCode size={20} /> {t("HTML source", "مصدر HTML")}
          </h2>
          <label htmlFor="source">
            {t("HTML to scan", "شيفرة HTML للفحص")}
          </label>
          <textarea
            id="source"
            spellCheck={false}
            dir="ltr"
            value={html}
            maxLength={150000}
            onChange={(e) => changeSource(e.target.value)}
          />
          <div className="actions">
            <button
              className="button primary"
              disabled={!html.trim() || status === "running"}
              onClick={scan}
            >
              <ScanLine size={17} />
              {status === "running"
                ? t("Scanning…", "جارٍ الفحص…")
                : t("Run scan", "ابدأ الفحص")}
            </button>
            {status === "running" && (
              <button
                className="button"
                onClick={() => {
                  pending.current?.abort();
                  setStatus("cancelled");
                }}
              >
                {t("Cancel scan", "ألغِ الفحص")}
              </button>
            )}
            <button className="button" onClick={() => changeSource(sample)}>
              {t("Load example", "تحميل المثال")}
            </button>
          </div>
        </section>
        <section className="info-card">
          <h2>
            <ShieldCheck size={20} /> {t("Scan scope", "نطاق الفحص")}
          </h2>
          <p>
            {t(
              "HTML is rendered in a sandbox. Pasted scripts, external styles, and network requests are disabled. Paste inline styles to evaluate detectable contrast issues.",
              "يُعرض HTML في بيئة معزولة. تُعطّل البرامج النصية والأنماط الخارجية واتصالات الشبكة. أرفق الأنماط ضمن HTML لفحص التباين القابل للكشف.",
            )}
          </p>
          <p>
            {t(
              "Automated checks cover selected accessibility rules. Review incomplete checks manually and test with assistive technology.",
              "تغطي الفحوص الآلية قواعد محددة. راجع الفحوص غير الحاسمة يدويًا واختبر باستخدام التقنيات المساعدة.",
            )}
          </p>
        </section>
      </div>
      <iframe
        ref={frame}
        className="audit-frame"
        tabIndex={-1}
        aria-hidden="true"
        sandbox="allow-scripts"
        title={t("Isolated audit document", "مستند الفحص المعزول")}
      />
      <div role="status" className="scan-status" data-state={status}>
        {status === "error"
          ? t(
              "The scan could not finish. Try simpler HTML.",
              "تعذّر إكمال الفحص. جرّب HTML أبسط.",
            )
          : status === "cancelled"
            ? t("Scan cancelled.", "أُلغي الفحص.")
            : status === "running"
              ? t("Running automated checks.", "جارٍ تشغيل الفحوص الآلية.")
              : report
                ? t(
                    `${report.violations.length} issue types · ${report.incomplete.length} need manual review`,
                    `${report.violations.length} أنواع مشكلات · ${report.incomplete.length} تحتاج مراجعة يدوية`,
                  )
                : ""}
      </div>
      {report && (
        <section className="info-card report">
          <div className="section-title">
            <h2>{t("Audit report", "تقرير التدقيق")}</h2>
            <button className="button" onClick={download}>
              <Download size={16} />
              {t("Export JSON", "تصدير JSON")}
            </button>
          </div>
          {report.violations.length === 0 && (
            <p>
              {t(
                "No violations were detected by the checks that ran.",
                "لم تكشف الفحوص المنفذة أي مخالفات.",
              )}
            </p>
          )}
          {report.violations.map((issue) => {
            const localized = t("", "ar") ? arabicRule(issue.id) : undefined;
            return (
              <details key={issue.id}>
                <summary>
                  <strong lang={localized ? "ar" : "en"}>
                    {localized?.[0] ?? issue.help}
                  </strong>{" "}
                  <span className="badge">
                    {t(issue.impact ?? "Unrated", arabicSeverity(issue.impact))}
                  </span>{" "}
                  <span>{issue.nodes.length}</span>
                </summary>
                <p lang={localized ? "ar" : "en"}>
                  {localized?.[1] ?? issue.description}
                </p>
                {localized && <p>{localized[2]}</p>}
                <p>
                  <code dir="ltr">{issue.id}</code>
                </p>
                {localized && <p lang="en">{issue.help}</p>}
                <ul>
                  {issue.nodes.map((node, i) => (
                    <li key={i}>
                      <code dir="ltr">{node.target.join(" › ")}</code>
                      <pre>{node.html}</pre>
                      <p lang="en">{node.failureSummary}</p>
                    </li>
                  ))}
                </ul>
                <a href={issue.helpUrl}>
                  {t(
                    "Read the axe-core remediation guide",
                    "اقرأ دليل إصلاح القاعدة من axe-core",
                  )}
                </a>
              </details>
            );
          })}
          {report.incomplete.length > 0 && (
            <details>
              <summary>
                {t("Checks needing manual review", "فحوص تحتاج مراجعة يدوية")}
              </summary>
              <ul>
                {report.incomplete.map((issue) => (
                  <li key={issue.id}>
                    <span
                      lang={
                        t("en", "ar") === "ar" && arabicRule(issue.id)
                          ? "ar"
                          : "en"
                      }
                    >
                      {t(issue.help, arabicRule(issue.id)?.[0] ?? issue.help)}
                    </span>{" "}
                    <code dir="ltr">{issue.id}</code>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>
      )}
    </>
  );
}
