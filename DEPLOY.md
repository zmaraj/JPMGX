# Deploying AGX Technologies

Two pieces go to two places:

| Part | Goes to | Why |
|---|---|---|
| `frontend/` — Next.js site and JPMGX app | **Vercel** | Built by the Next.js team; free; redeploys on push |
| `backend/` — FastAPI calculation service | **Render** | Needs a long-running Python process, which Vercel does not provide |

They are connected by one setting. The browser only ever talks to Vercel; Vercel's
server talks to Render through the proxy at `/api/agx`. The calculation service is
never called from a browser, so it needs no CORS configuration and does not have to
be guessable.

---

## Step 1 — Backend to Render

1. Sign in at **render.com** with GitHub.
2. **New → Blueprint**, pick the `zmaraj/JPMGX` repository. Render reads `render.yaml`.
3. Approve. It runs `pip install -e .` then
   `uvicorn agx.api.main:app --host 0.0.0.0 --port $PORT` from `backend/`.
4. When it finishes, copy the service URL, e.g. `https://agx-api.onrender.com`.
5. Check it: open `https://<your-url>/health`. You want
   `{"status":"ok","models":6,"domains":5,...}`.

If you prefer a different host, `backend/Dockerfile` works on anything that takes a
container (Fly.io, Railway, Cloud Run).

## Step 2 — Frontend to Vercel

1. Sign in at **vercel.com** with GitHub, **Add New → Project**, import `zmaraj/JPMGX`.
2. **Set Root Directory to `frontend`.** This is the one setting people miss — the
   repository root has no `package.json`, so the build fails without it. Framework
   detection and build commands can stay as Vercel suggests.
3. Add one environment variable:

   | Name | Value |
   |---|---|
   | `AGX_API_URL` | `https://agx-api.onrender.com` (your Step 1 URL, no trailing slash) |

   **Do not add `NEXT_PUBLIC_API_URL`.** It is compiled into the JavaScript sent to
   every visitor, so setting it to a localhost address points visitors at their own
   machine. It exists for local development only.
4. Deploy.

## Step 3 — Check it end to end

On the live site:

- Homepage hero animates, and the equations drift slowly.
- The HVAC demonstration on the homepage returns numbers when you move a slider.
  That proves Vercel is reaching Render.
- `/jpmgx/start` loads the industry list.
- Submit the compressor example and run it through to a decision.

If the demonstration says "Service unavailable", `AGX_API_URL` is wrong or the Render
service is asleep. Open `https://<render-url>/health` directly to tell which.

---

## Things to know before you share the link

**The first visit after idle is slow.** Render's free plan spins the service down
after about 15 minutes of no traffic. The next request takes roughly 50 seconds to
wake it. The site still loads instantly; only the calculation parts wait. Paid plans
remove this.

**Saved requests do not survive a restart.** The free plan's filesystem is ephemeral,
so the SQLite database is wiped on each deploy and each spin-down. Calculations work
exactly the same, but request history resets. To keep history, attach a Render disk
(paid) and set `AGX_DB` to a path on it — both are prepared and commented in
`render.yaml`. The longer-term answer is PostgreSQL, as the architecture directive
already anticipates.

**There is no sign-in, and requests are not separated between clients.** Anyone with
the link can read every request submitted on that deployment. This is stated on
`/legal/security`. Use synthetic or non-confidential values until authentication and
client separation exist.

**The proxy is not authentication.** `frontend/app/api/agx/[...path]/route.ts`
restricts which upstream routes are reachable, which stops `/docs` and anything
unlisted being exposed, but it does not identify who is calling. If you deploy
somewhere carrying real client work, remove `GET /runs` and `GET /runs/{id}` from the
allowlist until access control is built.

## Costs

Both free tiers cover this. Nothing above needs a paid plan unless you want the
always-on service or persistent history, which are called out individually.
