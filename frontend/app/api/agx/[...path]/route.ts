import type { NextRequest } from "next/server";

/**
 * Same-origin proxy to the AGX calculation service.
 *
 * Directive section 23. The browser must never be told to call the calculation
 * service directly: a public deployment that hands the visitor an address such as
 * http://127.0.0.1:8000 sends them to their own machine, where nothing is running.
 * So the browser talks to this route on its own origin, and only the server knows
 * where the service actually lives, from AGX_API_URL. That also removes the need
 * for CORS between the two.
 */

/**
 * Where the calculation service lives, from the server environment only.
 *
 * Accepts either a full URL or a bare hostname. Render's blueprint wires services
 * together with `fromService`, which yields a hostname with no scheme, so a bare
 * host is normalised to https rather than failing. A host that is plainly local
 * stays on http so development keeps working.
 */
function resolveUpstream(raw: string): string {
  const value = raw.trim().replace(/\/+$/, "");
  if (/^https?:\/\//i.test(value)) return value;
  const local = /^(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\])(:\d+)?$/i.test(value);
  return `${local ? "http" : "https"}://${value}`;
}

const UPSTREAM = resolveUpstream(process.env.AGX_API_URL ?? "http://127.0.0.1:8000");
/**
 * How long to wait for the calculation service.
 *
 * Generous on purpose. In normal operation a response takes milliseconds, so this
 * only matters when something is wrong — and the thing most likely to be wrong is a
 * free-tier host waking from idle, which can take the better part of a minute.
 * Waiting beats showing an error to someone whose request would have succeeded.
 */
const TIMEOUT_MS = Number(process.env.AGX_API_TIMEOUT_MS ?? 45_000);

/** Headers worth passing upstream. Hop-by-hop and host headers are dropped. */
const FORWARD_REQUEST_HEADERS = ["content-type", "accept"];

/**
 * Permitted upstream routes, directive section 16.
 *
 * A same-origin proxy is NOT an authentication mechanism. Until the service has
 * authentication and client data separation, this allowlist is the only thing
 * limiting what the proxy can reach, so it is deliberately narrow: anything not
 * matched here is refused before a request leaves this process. Adding a route
 * here grants the public internet access to it.
 *
 * `GET /runs` and `GET /runs/{id}` are included because the workbench needs them
 * and this release has no accounts, which means request history is shared by every
 * visitor to a deployment. That is recorded on /legal/security, and the history
 * routes must be removed from this list for any deployment carrying confidential
 * work until access control exists.
 */
const ALLOWED: { method: "GET" | "POST"; pattern: RegExp }[] = [
  { method: "GET", pattern: /^health$/ },
  { method: "GET", pattern: /^models$/ },
  { method: "GET", pattern: /^models\/[A-Za-z0-9_.-]+$/ },
  { method: "GET", pattern: /^domains$/ },
  { method: "GET", pattern: /^domains\/[A-Za-z0-9_.-]+$/ },
  { method: "GET", pattern: /^runs$/ },
  { method: "GET", pattern: /^runs\/[A-Za-z0-9_-]+$/ },
  { method: "GET", pattern: /^custom-requests$/ },
  { method: "GET", pattern: /^custom-requests\/[A-Za-z0-9_-]+$/ },
  { method: "POST", pattern: /^custom-requests$/ },
  { method: "POST", pattern: /^simulate$/ },
  { method: "POST", pattern: /^analyze$/ },
  { method: "POST", pattern: /^runs\/[A-Za-z0-9_-]+\/execute$/ },
  { method: "POST", pattern: /^runs\/[A-Za-z0-9_-]+\/decision$/ },
];

function permitted(method: string, path: string[]): boolean {
  const joined = path.join("/");
  return ALLOWED.some((rule) => rule.method === method && rule.pattern.test(joined));
}

export const dynamic = "force-dynamic";

/**
 * Serverless platforms cut a function off at their own limit, which defaults lower
 * than TIMEOUT_MS above. Without this the platform kills the request first and the
 * visitor gets its error page instead of the structured message below. Raising it
 * keeps the handling in this file, where a failure is reported honestly rather than
 * being dressed up as a result.
 */
export const maxDuration = 60;

async function proxy(req: NextRequest, path: string[]) {
  if (!permitted(req.method, path)) {
    return Response.json(
      { error: "This route is not available.", code: "route_not_permitted" },
      { status: 404, headers: { "cache-control": "no-store" } },
    );
  }

  const search = req.nextUrl.search;
  const target = `${UPSTREAM}/${path.map(encodeURIComponent).join("/")}${search}`;

  const headers = new Headers();
  for (const name of FORWARD_REQUEST_HEADERS) {
    const value = req.headers.get(name);
    if (value) headers.set(name, value);
  }

  const hasBody = req.method !== "GET" && req.method !== "HEAD";

  try {
    const upstream = await fetch(target, {
      method: req.method,
      headers,
      // Streaming the body through keeps JSON and multipart uploads working
      // without this route needing to understand either.
      body: hasBody ? req.body : undefined,
      duplex: hasBody ? "half" : undefined,
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
      redirect: "manual",
    } as RequestInit);

    // Pass the service's own status and body through untouched, so a 422 keeps its
    // {"error", "field"} shape and the form can still highlight the right input.
    const body = await upstream.arrayBuffer();
    const out = new Headers();
    const contentType = upstream.headers.get("content-type");
    if (contentType) out.set("content-type", contentType);
    out.set("cache-control", "no-store");
    const disposition = upstream.headers.get("content-disposition");
    if (disposition) out.set("content-disposition", disposition);

    return new Response(body, { status: upstream.status, headers: out });
  } catch (err) {
    const timedOut = err instanceof Error && err.name === "TimeoutError";
    // Never invent a successful result when the service is unreachable.
    return Response.json(
      {
        error: timedOut
          ? "The calculation service did not respond in time. Please try again."
          : "The calculation service is unavailable right now.",
        code: timedOut ? "upstream_timeout" : "upstream_unreachable",
      },
      { status: timedOut ? 504 : 503, headers: { "cache-control": "no-store" } },
    );
  }
}

export async function GET(req: NextRequest, ctx: RouteContext<"/api/agx/[...path]">) {
  const { path } = await ctx.params;
  return proxy(req, path);
}

export async function POST(req: NextRequest, ctx: RouteContext<"/api/agx/[...path]">) {
  const { path } = await ctx.params;
  return proxy(req, path);
}
