/// <reference types="vite/client" />
import axeSource from "axe-core/axe.min.js?raw";
import {
  auditOptions,
  type AuditReport,
} from "../../packages/accessibility-core/audit-options";

function isolatedDocument(html: string, nonce: string, id: string) {
  const parsed = document.createElement("template");
  parsed.innerHTML = html.replace(/<!doctype[^>]*>/i, "");
  parsed.content
    .querySelectorAll(
      "script, iframe, frame, object, embed, portal, base, meta, link, noscript",
    )
    .forEach((node) => node.remove());
  for (const node of parsed.content.querySelectorAll("*")) {
    for (const attribute of [...node.attributes]) {
      if (
        /^on/i.test(attribute.name) ||
        [
          "target",
          "srcdoc",
          "action",
          "formaction",
          "ping",
          "autofocus",
          "nonce",
        ].includes(attribute.name)
      )
        node.removeAttribute(attribute.name);
      if (attribute.name === "href" && !attribute.value.startsWith("#"))
        node.setAttribute("href", "#");
    }
  }
  const source = html.match(/<html\b[^>]*>/i)?.[0] ?? "";
  const language = source.match(/\blang\s*=\s*["']?([\w-]+)/i)?.[1] ?? "";
  const title = parsed.content.querySelector("title");
  const titleMarkup = title?.outerHTML ?? "";
  title?.remove();
  const run = `addEventListener('load', async () => {
    const id=${JSON.stringify(id)};
    try {
      const {url,timestamp,violations,incomplete,passes} = await axe.run(${JSON.stringify(auditOptions)});
      parent.postMessage({id,report:{url,timestamp,violations,incomplete,passes}}, '*');
    } catch {
      parent.postMessage({id,error:true}, '*');
    }
  });`;
  return `<!doctype html><html${language ? ` lang="${language}"` : ""}><head><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src data:; form-action 'none'; base-uri 'none'">${titleMarkup}<script nonce="${nonce}">${axeSource.replace(/<\/script/gi, "<\\/script")}\n${run}</script></head><body>${parsed.innerHTML}</body></html>`;
}

export function auditFrame(
  frame: HTMLIFrameElement,
  html: string,
  signal?: AbortSignal,
): Promise<AuditReport> {
  const nonce = Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) =>
    n.toString(16).padStart(8, "0"),
  ).join("");
  const id = Array.from(crypto.getRandomValues(new Uint32Array(4)), (n) =>
    n.toString(16).padStart(8, "0"),
  ).join("");
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    function abort() {
      cleanup();
      frame.srcdoc = "";
      reject(signal?.reason);
    }
    const cleanup = () => {
      signal?.removeEventListener("abort", abort);
      clearTimeout(timer);
      window.removeEventListener("message", receive);
    };
    const timer = window.setTimeout(() => {
      cleanup();
      frame.srcdoc = "";
      reject(Error("Audit timed out"));
    }, 12000);
    function receive(event: MessageEvent) {
      if (
        event.source !== frame.contentWindow ||
        event.origin !== "null" ||
        event.data?.id !== id
      )
        return;
      cleanup();
      frame.srcdoc = "";
      if (event.data.error || !event.data.report) reject(Error("Audit failed"));
      else resolve(event.data.report as AuditReport);
    }
    signal?.addEventListener("abort", abort, { once: true });
    window.addEventListener("message", receive);
    frame.srcdoc = isolatedDocument(html, nonce, id);
  });
}
