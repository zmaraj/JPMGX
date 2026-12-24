/**
 * Where the browser sends calculation requests.
 *
 * The default is this site's own origin, handled by the proxy in
 * `app/api/agx/[...path]/route.ts`, which forwards to whatever `AGX_API_URL` points
 * at on the server. A public deployment must never hand the visitor a bare address
 * such as http://127.0.0.1:8000, because that resolves to the visitor's own machine.
 *
 * `NEXT_PUBLIC_API_URL` overrides this and makes the browser call the service
 * directly. That is for local development only, and requires matching CORS origins.
 */
export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api/agx";

/** How long the browser waits before giving up on a request. */
const REQUEST_TIMEOUT_MS = 25_000;

export type InputSpec = {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  default: number;
  min_exclusive: boolean;
  ms_key: string | null;
};
export type OutputSpec = {
  key: string;
  label: string;
  unit: string;
  decimals: number;
  kind: "number" | "text";
};
export type ModelInfo = {
  id: string;
  version: string;
  name: string;
  summary: string;
  inputs: InputSpec[];
  outputs: OutputSpec[];
  equations: string[];
  assumptions: string[];
  not_inferred: string;
  evidence_needed: string;
  identifiability: Record<string, boolean>;
};
export type Domain = {
  id: string;
  name: string;
  summary: string;
  models: { id: string; name: string; summary: string }[];
};
export type Extracted = {
  value: number;
  unit: string | null;
  source_text: string | null;
  note: string | null;
};
export type Proposal = {
  interpreter: "llm" | "rules";
  model_id: string | null;
  values: Record<string, Extracted>;
  missing: string[];
  rationale: string;
  warnings: string[];
};
export type Check = { name: string; passed: boolean; detail: string; severity: "fail" | "warn" };
export type Verification = { passed: boolean; scope: string; checks: Check[] };
export type Result = {
  model_id: string;
  model_version: string;
  inputs: Record<string, number>;
  outputs: Record<string, number | string>;
  verification: Verification;
  evidence: { origin: string; measured: boolean };
  status: string;
};
export type RunEvent = { ts: string; type: string; payload: Record<string, unknown> };
export type Run = {
  id: string;
  created_at: string;
  state: "AWAITING_REVIEW" | "EXECUTED" | "APPROVED" | "REJECTED" | "REVISION_REQUESTED";
  problem_text: string;
  domain_id: string | null;
  files: { filename: string | null; content_type: string | null; bytes: number; sha256: string }[];
  proposal: Proposal;
  model_id: string | null;
  inputs: Record<string, number> | null;
  result: Result | null;
  ms_sha256: string | null;
  decision: string | null;
  decision_note: string | null;
  decided_at: string | null;
  events: RunEvent[];
};
export type RunSummary = {
  id: string;
  created_at: string;
  state: Run["state"];
  model_id: string | null;
  decision: string | null;
};
export type CustomRequestInput = {
  industry_id: string;
  industry_name: string;
  catalogue_version: string;
  problem_text: string;
  equipment?: string;
  technical_info?: string;
  requested_outputs?: string[];
  missing_parameters?: string;
};
export type CustomRequestRecord = {
  id: string;
  created_at: string;
  state: string;
  industry_id: string;
  industry_name: string;
  equipment: string | null;
  problem_text: string;
  requested_outputs: string[];
  events: RunEvent[];
};
export type CustomRequestSummary = {
  id: string;
  created_at: string;
  state: string;
  industry_id: string;
  industry_name: string;
};
export type Health = {
  status: string;
  models: number;
  domains: number;
  interpreter: "llm" | "rules";
  reads_images: "ai" | "ocr" | null;
  reads_pdf: boolean;
  reads_text: boolean;
};

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public field?: string,
  ) {
    super(message);
  }
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      ...init,
    });
  } catch (err) {
    throw new ApiError(
      err instanceof Error && err.name === "TimeoutError"
        ? "The calculation service did not respond in time. Please try again."
        : "Cannot reach the calculation service. If you are running AGX locally, check that the backend is started (see the README).",
      0,
    );
  }
  if (!res.ok) {
    let message = `Request failed (${res.status}).`;
    let field: string | undefined;
    try {
      const body = await res.json();
      if (typeof body.error === "string") message = body.error;
      else if (typeof body.detail === "string") message = body.detail;
      else if (Array.isArray(body.detail)) message = body.detail.map((d: { msg: string }) => d.msg).join("; ");
      if (typeof body.field === "string") field = body.field;
    } catch {
      /* keep the generic message */
    }
    throw new ApiError(message, res.status, field);
  }
  return res.json() as Promise<T>;
}

export const api = {
  health: () => request<Health>("/health"),
  models: () => request<{ models: ModelInfo[] }>("/models").then((r) => r.models),
  model: (id: string) => request<ModelInfo>(`/models/${encodeURIComponent(id)}`),
  domains: () => request<{ domains: Domain[] }>("/domains").then((r) => r.domains),
  runs: () => request<{ runs: RunSummary[] }>("/runs").then((r) => r.runs),
  run: (id: string) => request<Run>(`/runs/${encodeURIComponent(id)}`),
  analyze: (text: string, files: File[], domainId?: string | null, modelId?: string | null) => {
    const form = new FormData();
    form.append("problem_text", text);
    if (domainId) form.append("domain_id", domainId);
    if (modelId) form.append("model_id", modelId);
    files.forEach((f) => form.append("files", f));
    return request<Run>("/analyze", { method: "POST", body: form });
  },
  /** Runs one model directly, without creating a saved run. Used by the home page demo. */
  simulate: (modelId: string, inputs: Record<string, number>) =>
    request<Result>("/simulate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model_id: modelId, inputs }),
    }),
  /** Records a problem that has no qualified model. Calculates nothing (V3.0 §9). */
  customRequests: () =>
    request<{ custom_requests: CustomRequestSummary[] }>("/custom-requests").then(
      (r) => r.custom_requests,
    ),
  createCustomRequest: (body: CustomRequestInput) =>
    request<CustomRequestRecord>("/custom-requests", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  execute: (id: string, modelId: string, values: Record<string, number>) =>
    request<Run>(`/runs/${encodeURIComponent(id)}/execute`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model_id: modelId, values }),
    }),
  decide: (id: string, decision: "approve" | "reject" | "revise", note: string) =>
    request<Run>(`/runs/${encodeURIComponent(id)}/decision`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ decision, note }),
    }),
};
