# Deploying AGX Technologies

Free, and effectively always up.

| Part | Host | Sleeps? |
|---|---|---|
| `frontend/` — the site and JPMGX workbench | **Vercel** (free) | Never |
| `backend/` — the calculation service | **Render** (free) | Only if nothing pings it |

The site is the thing visitors see first, so it goes on the host that never sleeps.
The calculation service sits on Render's free plan, which idles out after about 15
minutes — so a free uptime pinger keeps it awake. Step 4 covers that, and it is the
step that makes the difference between "instant" and "wait a minute".

The browser only ever talks to Vercel. Vercel talks to Render server-side through
its own `/api/agx` proxy, so the calculation service is never reached from a browser
and needs no CORS configuration.

---

## Step 1 — Push

Render and Vercel both read the repository, so the configuration has to be there.

```
git commit -m "Add deployment configuration" && git push
```

## Step 2 — Calculation service on Render

1. **render.com** → **Get Started** → sign in with GitHub → authorise `zmaraj/JPMGX`.
2. Dashboard → **New → Blueprint** → pick `zmaraj/JPMGX`. It reads `render.yaml`.
3. Name the group `agx`, click **Apply**. The build takes about two minutes.
4. Copy the service URL, e.g. `https://agx-api.onrender.com`.
5. Check it: open `https://<your-url>/health`. You want
   `{"status":"ok","models":6,"domains":5,...}`.

## Step 3 — Website on Vercel

1. **vercel.com** → sign in with GitHub → **Add New → Project** → import `zmaraj/JPMGX`.
2. **Set Root Directory to `frontend`.** This is the step people miss. There is no
   `package.json` at the repository root, so the build fails without it. Everything
   else Vercel detects correctly.
3. Add one environment variable:

   | Name | Value |
   |---|---|
   | `AGX_API_URL` | your Render URL from Step 2 |

   **Do not add `NEXT_PUBLIC_API_URL`.** Anything with that prefix is compiled into
   the JavaScript every visitor downloads, so a localhost value there tells people's
   browsers to call their own machine.
4. **Deploy.** About two minutes.

## Step 4 — Keep the API awake

Without this, the first calculation after a quiet period waits roughly 50 seconds
while Render wakes up. A request every ten minutes prevents the service idling out.

1. Go to **cron-job.org** and create a free account (UptimeRobot works the same way).
2. **Create cronjob**:
   - URL: `https://<your-render-url>/health`
   - Schedule: **every 10 minutes**
   - Save and enable.
3. The dashboard should show successful 200 responses from then on.

`/health` is a cheap endpoint that touches no database, so pinging it costs nothing
meaningful.

**One thing to watch:** Render's free tier includes a monthly pool of instance hours,
roughly enough for a single service to run continuously. Keeping `agx-api` awake uses
most of that pool, so do not also keep a second free Render service awake — that is
part of why the website belongs on Vercel rather than alongside it.

## Step 5 — Check it end to end

On the Vercel URL:

- The homepage loads immediately, and the hero equations drift slowly.
- The HVAC demonstration returns numbers when you move a slider. **This is the one
  that matters** — it proves Vercel is reaching Render.
- `/jpmgx/start` loads the industry list.
- Submit the compressor example and take it through to a decision.

Every push to `main` now redeploys both automatically.

---

## Why this split

| Setup | Site speed | Cost |
|---|---|---|
| **Vercel + Render + pinger** | Instant, always | Free |
| Vercel + Render, no pinger | Instant, but first calculation waits ~50s | Free |
| Everything on Render, no pinger | **Whole site** waits ~50s after idle | Free |
| Everything on Render, paid | Instant | $7/month per service |

The third row is why the site is not on Render: when the website sleeps too, a
visitor gets a blank tab rather than a page with one slow panel.

## If something is wrong

**The demonstration says "Service unavailable."** Open the Render `/health` URL
directly. If that works, the link is the problem: check Vercel → Settings →
Environment Variables → `AGX_API_URL`, then redeploy (Vercel does not apply
environment changes to an existing build). If `/health` itself fails, read the
Render logs.

**The Vercel build fails.** Root Directory is almost certainly not set to `frontend`.

**A calculation hangs then errors.** Render was asleep and took longer than the
proxy's 45-second limit. Set up Step 4, or just try again — it will be awake now.

## What is still true on the free tier

**Request history resets on each deploy.** The free filesystem is ephemeral. With the
pinger running, history survives between deploys rather than emptying every quiet
hour, but a deploy still clears it. Calculations are completely unaffected. The fix
is a Render persistent disk (paid, commented into `render.yaml`) or PostgreSQL, which
the architecture directive already anticipates.

**There is no sign-in, and requests are not separated between clients.** Anyone with
the link can read every request on that deployment. This is stated on
`/legal/security`. Keep to synthetic or non-confidential values until authentication
exists. If the deployment ever carries real client work, remove `GET /runs` and
`GET /runs/{id}` from the allowlist in `frontend/app/api/agx/[...path]/route.ts`
first — the proxy restricts which routes are reachable, but it does not identify who
is calling.

## Costs

Nothing above costs anything. Payment only enters if you later want persistent
request history or want to drop the pinger.
