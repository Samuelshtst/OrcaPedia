import { NextResponse } from "next/server";
import type { AdminActionResult } from "../types/admin";

export function adminErrorStatus(reasonCode?: string): number {
  switch (reasonCode) {
    case "UNAUTHORIZED":
      return 401;
    case "FORBIDDEN":
    case "SELF_ESCALATION_BLOCKED":
    case "PAYMENT_STATUS_NOT_OVERRIDABLE":
    case "EVIDENCE_NOT_VERIFIED":
    case "COMPLIANCE_PREREQUISITE_MISSING":
    case "B2B_MODULE_DISABLED":
      return 403;
    case "NOT_FOUND":
      return 404;
    case "CONFLICT":
    case "IMMUTABLE_PUBLISHED_VERSION":
      return 409;
    case "CONFIG_SECRET_REJECTED":
    case "VALIDATION_ERROR":
      return 400;
    default:
      return 400;
  }
}

export function toAdminJsonResponse<T>(result: AdminActionResult<T>) {
  const status = result.ok ? 200 : adminErrorStatus(result.reasonCode);
  return NextResponse.json(result, { status });
}
