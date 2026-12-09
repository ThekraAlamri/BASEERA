import { useEffect, useRef, useState, type ReactNode } from "react";

export function useSentenceHighlight(
  sentence: string,
  source?: () => HTMLElement | null,
) {
  useEffect(() => {
    if (
      !sentence ||
      !source ||
      !CSS.highlights ||
      typeof Highlight === "undefined"
    )
      return;
    const root = source();
    if (!root) return;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      const start = node.textContent?.indexOf(sentence) ?? -1;
      if (start < 0 || !node.parentElement?.getClientRects().length) continue;
      const range = new Range();
      range.setStart(node, start);
      range.setEnd(node, start + sentence.length);
      CSS.highlights.set("baseera-sentence", new Highlight(range));
      return () => {
        CSS.highlights.delete("baseera-sentence");
      };
    }
  }, [sentence, source]);
}

export function ScrollTable({
  label,
  hint,
  children,
}: {
  label: string;
  hint: string;
  children: ReactNode;
}) {
  const region = useRef<HTMLDivElement>(null);
  const [overflow, setOverflow] = useState(false);
  useEffect(() => {
    const node = region.current;
    if (!node) return;
    const measure = () => setOverflow(node.scrollWidth > node.clientWidth + 1);
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    const table = node.querySelector("table");
    if (table) observer.observe(table);
    measure();
    return () => observer.disconnect();
  }, []);
  return (
    <>
      {overflow && <p className="table-hint">{hint}</p>}
      <div
        ref={region}
        className="sample-table"
        role={overflow ? "region" : undefined}
        aria-label={overflow ? label : undefined}
        tabIndex={overflow ? 0 : undefined}
      >
        {children}
      </div>
    </>
  );
}

export function readableText(node: HTMLElement | null) {
  if (!node) return "";
  const readingBlocks = [
    ...node.querySelectorAll<HTMLElement>("h1,h2,h3,h4,h5,h6,p,caption"),
  ];
  const content = readingBlocks
    .filter(
      (block) =>
        block.getClientRects().length > 0 &&
        !block.closest(
          "[data-no-speech], [aria-hidden='true'], [role='status'], .sr-only",
        ),
    )
    .map((block) => block.innerText.trim())
    .filter(Boolean);
  return (content.length ? content.join("\n") : node.innerText).trim();
}
