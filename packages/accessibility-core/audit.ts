import axe from "axe-core";
import { auditOptions, type AuditReport } from "./audit-options";
export type { AuditReport } from "./audit-options";
export async function audit(document: Document): Promise<AuditReport> {
  const { url, timestamp, violations, incomplete, passes } = await axe.run(
    document.documentElement,
    auditOptions,
  );
  return { url, timestamp, violations, incomplete, passes };
}
