"""Feature 4 — Explainable Smart Anomaly Detection Engine.

Applies transparent, documented security rules to stored SQLite events.
- Never flags normal activity without a documented rule.
- Deduplicates alerts via deterministic SHA-256 fingerprints.
- Explicitly discloses when historical baseline data is insufficient.
"""

from datetime import datetime
import hashlib
import json
import sqlite3
from typing import Any, Dict, List, Optional, Set
import uuid

from app.core.database import get_db_connection


def _parse_iso(ts: str) -> datetime | None:
    try:
        return datetime.fromisoformat(ts.replace("Z", "+00:00"))
    except ValueError:
        return None


def _fingerprint(rule_id: str, evidence_ids: List[str]) -> str:
    raw = f"{rule_id}::{'|'.join(sorted(evidence_ids))}"
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def _risk_level(score: int) -> str:
    if score >= 70:
        return "High"
    if score >= 40:
        return "Medium"
    return "Low"


def _entities_from_events(events: List[Dict[str, Any]]) -> Dict[str, List[str]]:
    users: Set[str] = set()
    devices: Set[str] = set()
    ips: Set[str] = set()
    files: Set[str] = set()

    for ev in events:
        if ev.get("actor"):
            users.add(ev["actor"])
        if ev.get("device"):
            devices.add(ev["device"])
        if ev.get("ip_address"):
            ips.add(ev["ip_address"])
        if ev.get("target"):
            files.add(ev["target"])

    return {
        "users": sorted(users),
        "devices": sorted(devices),
        "ip_addresses": sorted(ips),
        "files_and_targets": sorted(files),
    }


def _baseline_status(events: List[Dict[str, Any]]) -> Dict[str, Any]:
    distinct_days = {ev["timestamp"][:10] for ev in events if ev.get("timestamp")}
    sufficient = len(events) >= 30 and len(distinct_days) >= 3
    note = (
        f"Historical baseline evaluated across {len(events)} events over {len(distinct_days)} day(s)."
        if sufficient
        else (
            f"Limited baseline: only {len(events)} event(s) across {len(distinct_days)} day(s) are stored. "
            "Thresholds rely on transparent static rules rather than a multi-day behavioral baseline."
        )
    )
    return {
        "sufficient": sufficient,
        "event_count": len(events),
        "distinct_days": len(distinct_days),
        "note": note,
    }


def evaluate_rules(events: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Run deterministic anomaly rules over events and return candidate alerts."""
    ordered = sorted(events, key=lambda e: (e.get("timestamp", ""), e.get("id", "")))
    baseline = _baseline_status(ordered)
    candidates: List[Dict[str, Any]] = []

    by_actor: Dict[str, List[Dict[str, Any]]] = {}
    for ev in ordered:
        by_actor.setdefault(ev.get("actor", "unknown"), []).append(ev)

    # Rule 1: Repeated failed login attempts (>=3 failures by same actor)
    for actor, actor_events in by_actor.items():
        failed = [
            ev
            for ev in actor_events
            if ev.get("event_type") == "auth" and "fail" in ev.get("action", "").lower()
        ]
        if len(failed) >= 3:
            candidates.append(
                {
                    "rule_id": "repeated_failed_logins",
                    "title": f"Repeated failed login attempts ({actor})",
                    "description": (
                        f"Actor '{actor}' recorded {len(failed)} failed authentication events, "
                        "meeting the brute-force / credential-stuffing threshold (>=3)."
                    ),
                    "risk_score": min(90, 50 + len(failed) * 8),
                    "events": failed,
                    "baseline_note": baseline["note"],
                }
            )

    # Rule 2: Auth failure followed quickly by successful login (<=10 min)
    for actor, actor_events in by_actor.items():
        failed = [
            ev
            for ev in actor_events
            if ev.get("event_type") == "auth" and "fail" in ev.get("action", "").lower()
        ]
        successes = [
            ev
            for ev in actor_events
            if ev.get("event_type") == "auth" and "login_success" in ev.get("action", "").lower()
        ]
        for f_ev in failed:
            t_f = _parse_iso(f_ev.get("timestamp", ""))
            for s_ev in successes:
                t_s = _parse_iso(s_ev.get("timestamp", ""))
                if t_f and t_s and 0 < (t_s - t_f).total_seconds() <= 600:
                    candidates.append(
                        {
                            "rule_id": "failed_login_then_success",
                            "title": f"Failed MFA/login followed by success ({actor})",
                            "description": (
                                f"Actor '{actor}' failed authentication ({f_ev['id']}) and then logged in "
                                f"successfully ({s_ev['id']}) within 10 minutes. Verify whether retry was legitimate."
                            ),
                            "risk_score": 45,
                            "events": [f_ev, s_ev],
                            "baseline_note": baseline["note"],
                        }
                    )
                    break

    # Rule 3: Off-hours login activity (21:00–05:59 UTC static window)
    for ev in ordered:
        if ev.get("event_type") == "auth" and "login_success" in ev.get("action", "").lower():
            dt = _parse_iso(ev.get("timestamp", ""))
            if dt and (dt.hour >= 21 or dt.hour < 6):
                candidates.append(
                    {
                        "rule_id": "off_hours_login",
                        "title": f"Off-hours login activity ({ev['actor']})",
                        "description": (
                            f"Successful login {ev['id']} occurred at {ev['timestamp']} "
                            "(within static 21:00–05:59 UTC off-hours window)."
                        ),
                        "risk_score": 48,
                        "events": [ev],
                        "baseline_note": baseline["note"],
                    }
                )

    # Rule 4: Multiple sensitive file/database accesses by same actor (>=2)
    for actor, actor_events in by_actor.items():
        sensitive = [
            ev
            for ev in actor_events
            if ev.get("event_type") in ("file_access", "database")
            and any(k in ev.get("action", "").lower() for k in ("read", "query", "download", "archive"))
        ]
        if len(sensitive) >= 2:
            has_archive = any("archive" in ev.get("action", "").lower() for ev in sensitive)
            score = 68 if has_archive else 52
            candidates.append(
                {
                    "rule_id": "multiple_sensitive_accesses",
                    "title": f"Multiple sensitive resource accesses ({actor})",
                    "description": (
                        f"Actor '{actor}' performed {len(sensitive)} data/file access operations "
                        f"({', '.join(e['id'] for e in sensitive)})"
                        + (", including archive creation." if has_archive else ".")
                    ),
                    "risk_score": score,
                    "events": sensitive,
                    "baseline_note": baseline["note"],
                }
            )

    # Rule 5: Unusual outbound file upload / external transfer
    for ev in ordered:
        action = ev.get("action", "").lower()
        target = ev.get("target", "").lower()
        if "upload" in action and ("http://" in target or "https://" in target or "external" in target):
            candidates.append(
                {
                    "rule_id": "external_file_upload",
                    "title": f"External file upload detected ({ev['actor']})",
                    "description": (
                        f"Outbound upload {ev['id']} transferred data to external destination '{ev['target']}'."
                    ),
                    "risk_score": 86,
                    "events": [ev],
                    "baseline_note": baseline["note"],
                }
            )

    # Rule 6: Suspicious activity sequence (login -> data access -> upload [+ delete])
    for actor, actor_events in by_actor.items():
        login_evs = [e for e in actor_events if "login_success" in e.get("action", "").lower()]
        access_evs = [
            e
            for e in actor_events
            if e.get("event_type") in ("file_access", "database")
            and any(k in e.get("action", "").lower() for k in ("read", "query", "archive"))
        ]
        upload_evs = [e for e in actor_events if "upload" in e.get("action", "").lower()]
        delete_evs = [e for e in actor_events if "delete" in e.get("action", "").lower()]
        if login_evs and access_evs and upload_evs:
            chain = sorted(
                [*login_evs[:1], *access_evs, *upload_evs, *delete_evs],
                key=lambda e: e["timestamp"],
            )
            score = 92 if delete_evs else 80
            candidates.append(
                {
                    "rule_id": "suspicious_exfiltration_sequence",
                    "title": f"Suspicious exfiltration sequence ({actor})",
                    "description": (
                        f"Actor '{actor}' completed login → data access/archive → external upload"
                        + (" → artifact deletion" if delete_evs else "")
                        + f" across {len(chain)} linked event(s)."
                    ),
                    "risk_score": score,
                    "events": chain,
                    "baseline_note": baseline["note"],
                }
            )

    # Rule 7: Explicit DLP / policy alert
    for ev in ordered:
        if ev.get("event_type") == "alert" and ev.get("action") == "policy_triggered":
            candidates.append(
                {
                    "rule_id": "dlp_policy_triggered",
                    "title": f"Security DLP policy triggered ({ev['target']})",
                    "description": (
                        f"Monitoring rule '{ev['target']}' fired at {ev['timestamp']} (event {ev['id']})."
                    ),
                    "risk_score": 88,
                    "events": [ev],
                    "baseline_note": baseline["note"],
                }
            )

    return {"baseline": baseline, "candidates": candidates}


def _row_to_alert(row: Any) -> Dict[str, Any]:
    return {
        "id": row["id"],
        "rule_id": row["rule_id"],
        "title": row["title"],
        "description": row["description"],
        "risk_score": int(row["risk_score"]),
        "risk_level": row["risk_level"],
        "status": row["status"],
        "evidence_ids": json.loads(row["evidence_ids_json"] or "[]"),
        "entities": json.loads(row["entities_json"] or "{}"),
        "baseline_note": row["baseline_note"],
        "reviewer_note": row["reviewer_note"],
        "reviewed_by": row["reviewed_by"],
        "reviewed_at": row["reviewed_at"],
        "is_synthetic": bool(row["is_synthetic"]),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


def scan_and_store_alerts(events: List[Dict[str, Any]]) -> Dict[str, Any]:
    evaluation = evaluate_rules(events)
    created = 0
    skipped = 0

    conn = get_db_connection()
    try:
        for cand in evaluation["candidates"]:
            ev_ids = sorted({ev["id"] for ev in cand["events"]})
            fp = _fingerprint(cand["rule_id"], ev_ids)
            exists = conn.execute(
                "SELECT 1 FROM anomaly_alerts WHERE fingerprint = ?",
                (fp,),
            ).fetchone()
            if exists:
                skipped += 1
                continue

            alert_id = f"ALR-{uuid.uuid4().hex[:8].upper()}"
            entities = _entities_from_events(cand["events"])
            is_syn = 1 if all(ev.get("is_synthetic", True) for ev in cand["events"]) else 0
            conn.execute(
                """
                INSERT INTO anomaly_alerts (
                    id, fingerprint, rule_id, title, description, risk_score, risk_level,
                    status, evidence_ids_json, entities_json, baseline_note, is_synthetic
                ) VALUES (?, ?, ?, ?, ?, ?, ?, 'open', ?, ?, ?, ?)
                """,
                (
                    alert_id,
                    fp,
                    cand["rule_id"],
                    cand["title"],
                    cand["description"],
                    int(cand["risk_score"]),
                    _risk_level(int(cand["risk_score"])),
                    json.dumps(ev_ids),
                    json.dumps(entities),
                    cand["baseline_note"],
                    is_syn,
                ),
            )
            created += 1
        conn.commit()
        total_row = conn.execute("SELECT COUNT(*) AS total FROM anomaly_alerts").fetchone()
        total = int(total_row["total"]) if total_row else 0
    except sqlite3.IntegrityError:
        conn.rollback()
        raise
    finally:
        conn.close()

    return {
        "scanned_events": len(events),
        "created_alerts": created,
        "skipped_duplicates": skipped,
        "total_alerts": total,
        "baseline": evaluation["baseline"],
    }


def list_alerts(
    *,
    status: Optional[str] = None,
    risk_level: Optional[str] = None,
    search: Optional[str] = None,
) -> Dict[str, Any]:
    clauses: List[str] = []
    params: List[Any] = []
    if status:
        clauses.append("status = ?")
        params.append(status.strip().lower())
    if risk_level:
        clauses.append("risk_level = ?")
        params.append(risk_level.strip().capitalize())
    if search:
        term = f"%{search.strip()}%"
        clauses.append("(id LIKE ? OR title LIKE ? OR description LIKE ? OR rule_id LIKE ?)")
        params.extend([term, term, term, term])

    where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""

    conn = get_db_connection()
    try:
        rows = conn.execute(
            f"SELECT * FROM anomaly_alerts {where_sql} ORDER BY risk_score DESC, id ASC",
            params,
        ).fetchall()
        all_rows = conn.execute("SELECT risk_level, status FROM anomaly_alerts").fetchall()
    finally:
        conn.close()

    summary = {
        "total": len(all_rows),
        "high": sum(1 for r in all_rows if r["risk_level"] == "High"),
        "medium": sum(1 for r in all_rows if r["risk_level"] == "Medium"),
        "low": sum(1 for r in all_rows if r["risk_level"] == "Low"),
        "open": sum(1 for r in all_rows if r["status"] == "open"),
        "reviewed": sum(1 for r in all_rows if r["status"] == "reviewed"),
        "confirmed": sum(1 for r in all_rows if r["status"] == "confirmed"),
        "dismissed": sum(1 for r in all_rows if r["status"] == "dismissed"),
    }
    return {
        "summary": summary,
        "items": [_row_to_alert(r) for r in rows],
    }


def get_alert(alert_id: str) -> Optional[Dict[str, Any]]:
    conn = get_db_connection()
    try:
        row = conn.execute("SELECT * FROM anomaly_alerts WHERE id = ?", (alert_id,)).fetchone()
        return _row_to_alert(row) if row else None
    finally:
        conn.close()


def update_alert_status(
    *,
    alert_id: str,
    new_status: str,
    reviewer_email: str,
    reviewer_note: str = "",
) -> Optional[Dict[str, Any]]:
    conn = get_db_connection()
    try:
        cursor = conn.execute(
            """
            UPDATE anomaly_alerts
            SET status = ?,
                reviewer_note = ?,
                reviewed_by = ?,
                reviewed_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now'),
                updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')
            WHERE id = ?
            """,
            (new_status, reviewer_note.strip(), reviewer_email, alert_id),
        )
        conn.commit()
        if cursor.rowcount == 0:
            return None
    finally:
        conn.close()
    return get_alert(alert_id)
