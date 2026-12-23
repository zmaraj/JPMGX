"""Saved runs and an append-only audit log, in SQLite (built into Python).

Each request becomes a run. Every step appends an event, and events are never edited or
deleted. For production this moves to PostgreSQL with the same shape. Uploaded file
contents are NOT stored, only name, type, size and a SHA-256 fingerprint."""

from __future__ import annotations

import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterator

SCHEMA = """
CREATE TABLE IF NOT EXISTS runs (
  id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL,
  state TEXT NOT NULL,
  problem_text TEXT NOT NULL,
  domain_id TEXT,
  files_json TEXT NOT NULL,
  proposal_json TEXT NOT NULL,
  model_id TEXT,
  inputs_json TEXT,
  result_json TEXT,
  ms_json TEXT,
  ms_sha256 TEXT,
  decision TEXT,
  decision_note TEXT,
  decided_at TEXT
);
CREATE TABLE IF NOT EXISTS events (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL,
  ts TEXT NOT NULL,
  type TEXT NOT NULL,
  payload_json TEXT NOT NULL
);
"""

_JSON_COLUMNS = {"files_json": "files", "proposal_json": "proposal", "inputs_json": "inputs",
                 "result_json": "result", "ms_json": "ms"}


def db_path() -> Path:
    default = Path(__file__).resolve().parents[2] / "data" / "agx.db"
    return Path(os.environ.get("AGX_DB", default))


@contextmanager
def connect() -> Iterator[sqlite3.Connection]:
    path = db_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    try:
        conn.executescript(SCHEMA)
        try:  # migrate databases created before domain_id existed
            conn.execute("ALTER TABLE runs ADD COLUMN domain_id TEXT")
        except sqlite3.OperationalError:
            pass
        yield conn
        conn.commit()
    finally:
        conn.close()


def now() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def _row_to_dict(row: sqlite3.Row) -> dict[str, Any]:
    out: dict[str, Any] = {}
    for key in row.keys():
        if key in _JSON_COLUMNS:
            out[_JSON_COLUMNS[key]] = json.loads(row[key]) if row[key] is not None else None
        else:
            out[key] = row[key]
    return out


def add_event(conn: sqlite3.Connection, run_id: str, type_: str, payload: dict[str, Any]) -> None:
    conn.execute("INSERT INTO events (run_id, ts, type, payload_json) VALUES (?,?,?,?)",
                 (run_id, now(), type_, json.dumps(payload)))


def create_run(
    run_id: str, problem_text: str, files: list[dict[str, Any]], proposal: dict[str, Any],
    domain_id: str | None = None,
) -> None:
    with connect() as c:
        c.execute(
            "INSERT INTO runs (id, created_at, state, problem_text, domain_id, files_json, proposal_json) "
            "VALUES (?,?,?,?,?,?,?)",
            (run_id, now(), "AWAITING_REVIEW", problem_text, domain_id, json.dumps(files), json.dumps(proposal)),
        )
        add_event(c, run_id, "created", {"files": len(files), "interpreter": proposal.get("interpreter"),
                                         "model_id": proposal.get("model_id"), "domain_id": domain_id})


def get_run(run_id: str) -> dict[str, Any] | None:
    with connect() as c:
        row = c.execute("SELECT * FROM runs WHERE id = ?", (run_id,)).fetchone()
        if row is None:
            return None
        run = _row_to_dict(row)
        events = c.execute("SELECT ts, type, payload_json FROM events WHERE run_id = ? ORDER BY seq", (run_id,))
        run["events"] = [{"ts": e["ts"], "type": e["type"], "payload": json.loads(e["payload_json"])} for e in events]
        return run


def list_runs(limit: int = 50) -> list[dict[str, Any]]:
    with connect() as c:
        rows = c.execute("SELECT id, created_at, state, model_id, decision FROM runs ORDER BY created_at DESC, rowid DESC LIMIT ?",
                         (limit,)).fetchall()
        return [dict(r) for r in rows]


def record_execution(run_id: str, model_id: str, inputs: dict[str, Any], result: dict[str, Any],
                     ms: dict[str, Any], ms_sha256: str) -> None:
    with connect() as c:
        c.execute(
            "UPDATE runs SET state='EXECUTED', model_id=?, inputs_json=?, result_json=?, ms_json=?, ms_sha256=? WHERE id=?",
            (model_id, json.dumps(inputs), json.dumps(result), json.dumps(ms), ms_sha256, run_id),
        )
        add_event(c, run_id, "executed", {"model_id": model_id, "ms_sha256": ms_sha256,
                                          "verification_passed": result["verification"]["passed"]})


def record_decision(run_id: str, decision: str, note: str) -> None:
    state = {"approve": "APPROVED", "reject": "REJECTED", "revise": "REVISION_REQUESTED"}[decision]
    with connect() as c:
        c.execute("UPDATE runs SET state=?, decision=?, decision_note=?, decided_at=? WHERE id=?",
                  (state, decision, note, now(), run_id))
        add_event(c, run_id, decision, {"note": note})
