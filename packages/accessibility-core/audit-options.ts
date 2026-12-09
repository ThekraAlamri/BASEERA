import type { AxeResults, RunOptions } from "axe-core";
export type AuditReport = Pick<
  AxeResults,
  "url" | "timestamp" | "violations" | "incomplete" | "passes"
>;
export const auditOptions: RunOptions = {
  runOnly: {
    type: "tag",
    values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"],
  },
  rules: { "frame-tested": { enabled: false } },
};
