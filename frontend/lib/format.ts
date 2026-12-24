export function fmtNumber(value: number, decimals = 2): string {
  // Avoid "-0.00" and floating-point dust such as -108080.00000000004.
  const rounded = Number(value.toFixed(decimals));
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(Object.is(rounded, -0) ? 0 : rounded);
}

export function fmtDate(iso: string): string {
  return new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function fmtBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export const STATE_LABEL: Record<string, string> = {
  AWAITING_REVIEW: "Awaiting review",
  EXECUTED: "Calculated, awaiting decision",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  REVISION_REQUESTED: "Revision requested",
};

export const STATE_TONE: Record<string, string> = {
  AWAITING_REVIEW: "bg-warn",
  EXECUTED: "bg-navy",
  APPROVED: "bg-ok",
  REJECTED: "bg-bad",
  REVISION_REQUESTED: "bg-warn",
};

export const EVENT_LABEL: Record<string, string> = {
  created: "Request received",
  executed: "Numbers confirmed, calculated and checked",
  approve: "Approved",
  reject: "Rejected",
  revise: "Revision requested",
};

/** The backend never claims what the data cannot determine; say so plainly. */
export function fmtTextOutput(value: string): string {
  if (value === "UNKNOWN") return "Not determined";
  if (value === "NOT_IDENTIFIABLE") return "Not determined from the data";
  return value;
}

export function sentence(t: string): string {
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
}

/** Mirrors InputSpec.describe() in the backend, for showing an input's accepted range. */
export function describeRange(spec: {
  min: number;
  max: number;
  unit: string;
  min_exclusive: boolean;
}): string {
  const lower = spec.min_exclusive ? ">" : "≥";
  const trim = (n: number) => (Number.isInteger(n) ? String(n) : String(parseFloat(n.toFixed(6))));
  const unit = spec.unit ? ` ${spec.unit}` : "";
  return `${lower} ${trim(spec.min)} and ≤ ${trim(spec.max)}${unit}`;
}
