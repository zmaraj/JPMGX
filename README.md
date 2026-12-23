# AGX Technologies

Engineering analysis and simulation platform. Built to the blueprint in the
AGX / JPMGX Master Reconstruction Manual (Part 04, "Software project reconstruction").

```
backend/    Python + FastAPI. Models, verification, interpreter, saved runs, API, tests
frontend/   Website (Next.js + TypeScript). A shell for now; the designed site comes next
```

## How it works

```
Problem (text, photo, file)
   -> 1. UNDERSTAND   an interpreter proposes a model and the values the evidence states
   -> 2. CONFIRM      a person reviews and corrects every value
   -> 3. CALCULATE    deterministic, tested code solves it (equation -> algorithm -> code)
   -> 4. VERIFY       the result is recomputed a second way and sanity-checked
   -> 5. APPROVE      a person approves, rejects or asks for revision
```

**The AI reads; the code calculates.** The interpreter can only pick from the registry of
qualified models and fill in a form. It cannot write equations or code, and it never does the
arithmetic. Everything it returns is re-validated (unknown model names, unknown inputs,
non-numbers and wrong units are rejected), and a person confirms the values before anything
runs. Approval is blocked if any verification check fails. Every step is saved to an
append-only audit log.

**No API key is needed.** By default a built-in reader does the understanding, for free and
offline. It routes by keywords, finds numbers with their units (and converts: ft to m, mF to F,
kV to V, ms to s, W to kW, and so on), and reads attached text, CSV and PDF files. Photos are
read by offline text recognition (OCR) if you install the optional add-on (see below). It is
deliberately cautious: when it cannot tell which number is which, it leaves the field blank and
the person fills it in, and it only recognises ordinary phrasings. The optional AI interpreter
handles messier descriptions.

## One-time setup

1. Install **Python 3.10 or newer** (python.org) and **Node.js 20 or newer** (nodejs.org). Install **Git**.
2. Open this folder in VS Code (File > Open Folder). Accept the prompt to install the recommended extensions.

### Backend

```
cd backend
python -m venv .venv
```

Activate it: Windows PowerShell `.venv\Scripts\Activate.ps1`, Mac/Linux `source .venv/bin/activate`. Then:

```
pip install -e ".[dev]"
python -m pytest -q
python -m uvicorn agx.api.main:app --reload --port 8000
```

All tests should pass. Open http://127.0.0.1:8000/docs for the interactive API page.
(`{"detail":"Not Found"}` at the bare address is normal; there is no page at `/`.)

If port 8000 is busy, run `pkill -f uvicorn` (Mac/Linux) or use `--port 8001`.

### Read photos without an API key (optional)

```
pip install -e ".[ocr]"
```

Restart the server; `/health` will show `"reads_images": "ocr"`. Text recognition can make
mistakes, so the app warns the person to check every value that came from a photo.

### Turn on the AI interpreter (optional)

```
pip install -e ".[llm]"
export ANTHROPIC_API_KEY="your-key"        # Windows PowerShell: $env:ANTHROPIC_API_KEY="your-key"
```

Restart the server; `/health` will then show `"interpreter": "llm"`. This reads photos, PDFs and
text files. It costs money per request, so keep the key private, never commit it, and never put
it in the frontend. The AI path is covered by tests using a fake client (including hostile
answers) but has not been run against a live key yet. Test it with a few real examples first.
Optional: `AGX_LLM_MODEL` overrides the model name.

### Frontend

```
cd frontend
npm install
npm run dev
```

Open http://localhost:3000.

## API

| Endpoint | What it does |
| --- | --- |
| `GET /health` | Status and which interpreter is active |
| `GET /models`, `GET /models/{id}` | Models with inputs, ranges, equations, assumptions and limits |
| `POST /analyze` | Form data: `problem_text` and optional `files`. Proposes a model and values. Creates a run |
| `POST /runs/{id}/execute` | `{"model_id"?, "values": {...}}`. Validates, calculates, verifies, records |
| `POST /runs/{id}/decision` | `{"decision": "approve"|"reject"|"revise", "note"}` |
| `GET /runs`, `GET /runs/{id}` | Saved runs with the audit trail |
| `POST /simulate` | One-shot calculation without saving |
| `POST /ms/run` | Run a Mathematical Structure (checks model, data items and units) |

Run states: `AWAITING_REVIEW` > `EXECUTED` > `APPROVED` / `REJECTED` / `REVISION_REQUESTED`.
Decided runs are locked. Runs are stored in `backend/data/agx.db` (SQLite). Uploaded file
contents are not stored, only name, type, size and a SHA-256 fingerprint.

## Models

| ID | Source in the manual |
| --- | --- |
| `ideal_capacitor_endpoint_v1` | DC bus, 800 V to 744 V worked case |
| `cycling_v1` | Compressor cycling (portal CYCLE-ACCOUNTING-v1.0) |
| `cooling_cop_v1` | Sensible cooling capacity and COP |
| `drone_hover_v1` | Quadcopter thrust and hover balance |
| `radio_horizon_v1` | ADS-B radio horizon, standard refraction |
| `pump_affinity_v1` | Pump / VFD affinity laws |

Tests check each model against the worked examples in the manual, plus edge cases, and confirm
the verification checks fail when an answer is tampered with. Model IDs other than the first
two are provisional and need reconciling with the registry.

## Adding a model

1. Copy a file in `backend/agx/models/`. Declare inputs with ranges, outputs, equations, assumptions and what is not inferred. Add a `verify` function that recomputes the answer a different way.
2. Add it to the list in `backend/agx/models/__init__.py` and its keywords in `backend/agx/pipeline/interpret.py`.
3. Write tests in `backend/tests/` against answers worked out by hand.
4. Change the model's version whenever its math changes.

## Status and next steps

Done: model contract, six models with verification, Mathematical Structure contract, interpreter
layer (free keyword and unit reader with file and photo reading, optional AI), saved runs with audit log, human approval gate, the website (overview, platform status, request, review, results, approval, history), 122 tests.

Next:
- Match the models to the portal's exact formulas (ADS-B geometric horizon, drone battery endurance)
- Business value (BVA / MLAE) and the MSSL readiness gate from the manual
- User accounts and PostgreSQL before any real customer data

Not built: authentication, real customer data handling, independent engineering validation.
Results are calculations from user-supplied values. They are not measured performance and are
not a substitute for review by a qualified engineer.
