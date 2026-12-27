"""Feature 1 — Evidence-Grounded AI Incident Reconstruction Engine.

Clusters stored SQLite events into chronological incident sequences using
shared session IDs, devices, actors, and explicit event cross-references.
Splits each incident into before / during / after phases and generates either:
- A deterministic Demo Mode explanation (default, zero invented facts), OR
- A configurable Gemini API summary when GEMINI_API_KEY is configured in `.env`.
"""

from datetime import datetime
import json
from typing import Any, Dict, List, Set

import httpx

from app.core.config import get_settings
from app.graph.adapter import build_temporal_graph


def _parse_iso(ts: str) -> datetime | None:
    try:
        return datetime.fromisoformat(ts.replace("Z", "+00:00"))
    except ValueError:
        return None


def _cluster_events(events: List[Dict[str, Any]], max_gap_minutes: int = 120) -> List[List[Dict[str, Any]]]:
    """Group related events using union-find over explicit links & temporal proximity."""
    ordered = sorted(events, key=lambda e: (e.get("timestamp", ""), e.get("id", "")))
    n = len(ordered)
    if n == 0:
        return []

    parent = list(range(n))

    def find(x: int) -> int:
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    def union(a: int, b: int) -> None:
        ra, rb = find(a), find(b)
        if ra != rb:
            parent[rb] = ra

    id_to_idx = {ev["id"]: i for i, ev in enumerate(ordered)}
    session_owner: Dict[str, int] = {}
    last_actor_idx: Dict[str, int] = {}
    last_device_idx: Dict[str, int] = {}

    for i, ev in enumerate(ordered):
        meta = ev.get("metadata") or {}
        ts = _parse_iso(ev.get("timestamp", ""))

        # Explicit event cross-references (DLP alerts, SOAR revocations, SOC cases)
        for ref_key in ("related_event_id", "triggered_by_alert"):
            ref = meta.get(ref_key)
            if isinstance(ref, str) and ref in id_to_idx:
                union(i, id_to_idx[ref])

        linked = meta.get("linked_events")
        if isinstance(linked, list):
            for ref in linked:
                if isinstance(ref, str) and ref in id_to_idx:
                    union(i, id_to_idx[ref])

        # Shared session_id
        session_id = meta.get("session_id")
        if isinstance(session_id, str) and session_id:
            if session_id in session_owner:
                union(i, session_owner[session_id])
            else:
                session_owner[session_id] = i

        # Same actor within temporal window
        actor = ev.get("actor")
        if actor:
            prev_i = last_actor_idx.get(actor)
            if prev_i is not None:
                prev_ts = _parse_iso(ordered[prev_i].get("timestamp", ""))
                if ts and prev_ts and abs((ts - prev_ts).total_seconds()) <= max_gap_minutes * 60:
                    union(i, prev_i)
            last_actor_idx[actor] = i

        # Same device within short temporal window (30 min)
        device = ev.get("device")
        if device:
            prev_d = last_device_idx.get(device)
            if prev_d is not None:
                prev_ts = _parse_iso(ordered[prev_d].get("timestamp", ""))
                if ts and prev_ts and abs((ts - prev_ts).total_seconds()) <= 30 * 60:
                    union(i, prev_d)
            last_device_idx[device] = i

    groups: Dict[int, List[Dict[str, Any]]] = {}
    for i, ev in enumerate(ordered):
        root = find(i)
        groups.setdefault(root, []).append(ev)

    clusters = list(groups.values())
    clusters.sort(key=lambda g: g[0].get("timestamp", ""), reverse=True)
    return clusters


def _extract_entities(cluster: List[Dict[str, Any]]) -> Dict[str, List[str]]:
    users: Set[str] = set()
    devices: Set[str] = set()
    ips: Set[str] = set()
    files_and_targets: Set[str] = set()
    applications: Set[str] = set()

    for ev in cluster:
        if ev.get("actor"):
            users.add(ev["actor"])
        if ev.get("device"):
            devices.add(ev["device"])
        if ev.get("ip_address"):
            ips.add(ev["ip_address"])
        if ev.get("target"):
            files_and_targets.add(ev["target"])
        if ev.get("application"):
            applications.add(ev["application"])

    return {
        "users": sorted(users),
        "devices": sorted(devices),
        "ip_addresses": sorted(ips),
        "files_and_targets": sorted(files_and_targets),
        "applications": sorted(applications),
    }


def _detect_suspicious_patterns(cluster: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    patterns: List[Dict[str, Any]] = []
    actions = [ev.get("action", "") for ev in cluster]

    failed_logins = [ev["id"] for ev in cluster if "fail" in ev.get("action", "").lower()]
    if failed_logins:
        patterns.append(
            {
                "rule": "failed_authentication_activity",
                "title": "Failed authentication attempt observed",
                "severity": "medium",
                "evidence_ids": failed_logins,
            }
        )

    sensitive_reads = [
        ev["id"]
        for ev in cluster
        if ev.get("event_type") in ("file_access", "database")
        and any(k in ev.get("action", "").lower() for k in ("read", "query", "download", "archive"))
    ]
    if len(sensitive_reads) >= 2:
        patterns.append(
            {
                "rule": "multi_resource_access",
                "title": "Multiple data/file access operations in sequence",
                "severity": "high" if any("archive" in ev.get("action", "").lower() for ev in cluster) else "medium",
                "evidence_ids": sensitive_reads,
            }
        )

    uploads = [ev["id"] for ev in cluster if "upload" in ev.get("action", "").lower() or ev.get("event_type") == "network"]
    if uploads:
        patterns.append(
            {
                "rule": "external_transfer_activity",
                "title": "Outbound upload / network transfer detected",
                "severity": "high",
                "evidence_ids": uploads,
            }
        )

    alerts = [ev["id"] for ev in cluster if ev.get("event_type") == "alert" and ev.get("action") == "policy_triggered"]
    if alerts:
        patterns.append(
            {
                "rule": "security_policy_alert",
                "title": "Automated DLP / policy alert triggered",
                "severity": "high",
                "evidence_ids": alerts,
            }
        )

    deletes = [ev["id"] for ev in cluster if "delete" in ev.get("action", "").lower()]
    if deletes and uploads:
        patterns.append(
            {
                "rule": "post_transfer_cleanup",
                "title": "Artifact deletion occurred after outbound transfer",
                "severity": "high",
                "evidence_ids": [*uploads, *deletes],
            }
        )

    # Full chain check: auth -> data access -> upload
    has_login = any("login_success" in a.lower() for a in actions)
    if has_login and sensitive_reads and uploads:
        chain_ids = [
            ev["id"]
            for ev in cluster
            if "login_success" in ev.get("action", "").lower()
            or ev["id"] in sensitive_reads
            or ev["id"] in uploads
        ]
        patterns.append(
            {
                "rule": "suspicious_exfiltration_sequence",
                "title": "Login → resource access/archive → external upload sequence",
                "severity": "high",
                "evidence_ids": chain_ids,
            }
        )

    return patterns


def _compute_risk(cluster: List[Dict[str, Any]], patterns: List[Dict[str, Any]]) -> Dict[str, Any]:
    score = 0
    weights = {"low": 5, "medium": 12, "high": 22, "critical": 32}
    max_event_score = 0
    for ev in cluster:
        val = weights.get(ev.get("severity", "low"), 5)
        if val > max_event_score:
            max_event_score = val
    score += max_event_score
    score += len(patterns) * 14
    score = min(100, score)

    if score >= 70:
        level = "High"
    elif score >= 40:
        level = "Medium"
    else:
        level = "Low"
    return {"score": score, "level": level}


def _split_phases(cluster: List[Dict[str, Any]]) -> Dict[str, List[Dict[str, Any]]]:
    """Split chronologically sorted events into before / during / after phases."""
    if not cluster:
        return {"before": [], "during": [], "after": []}

    # Anchor on the highest-severity event(s) in the cluster
    severity_rank = {"low": 1, "medium": 2, "high": 3, "critical": 4}
    peak_rank = max(severity_rank.get(ev.get("severity", "low"), 1) for ev in cluster)
    peak_indices = [
        i for i, ev in enumerate(cluster) if severity_rank.get(ev.get("severity", "low"), 1) == peak_rank
    ]

    first_peak = peak_indices[0]
    last_peak = peak_indices[-1]

    return {
        "before": cluster[:first_peak],
        "during": cluster[first_peak : last_peak + 1],
        "after": cluster[last_peak + 1 :],
    }


def _build_confirmed_evidence(cluster: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    return [
        {
            "event_id": ev["id"],
            "timestamp": ev["timestamp"],
            "fact": f"{ev['actor']} performed {ev['action']} on {ev['target']} ({ev['event_type']}, severity={ev['severity']}).",
            "source": "sqlite:events",
            "is_synthetic": bool(ev.get("is_synthetic", True)),
        }
        for ev in cluster
    ]


def _build_demo_summary(
    incident_id: str,
    cluster: List[Dict[str, Any]],
    phases: Dict[str, List[Dict[str, Any]]],
    patterns: List[Dict[str, Any]],
    risk: Dict[str, Any],
) -> Dict[str, Any]:
    start_ts = cluster[0]["timestamp"]
    end_ts = cluster[-1]["timestamp"]
    actors = sorted({ev["actor"] for ev in cluster if ev.get("actor")})

    before_ids = [ev["id"] for ev in phases["before"]]
    during_ids = [ev["id"] for ev in phases["during"]]
    after_ids = [ev["id"] for ev in phases["after"]]

    before_text = (
        f"Before peak activity ({', '.join(before_ids)}), logs record {', '.join(ev['action'] for ev in phases['before'])}."
        if before_ids
        else "No earlier prerequisite events were recorded in this cluster window."
    )
    during_text = (
        f"During peak activity ({', '.join(during_ids)}), logs record {', '.join(ev['action'] for ev in phases['during'])}."
    )
    after_text = (
        f"After peak activity ({', '.join(after_ids)}), logs record {', '.join(ev['action'] for ev in phases['after'])}."
        if after_ids
        else "No subsequent follow-up events were recorded after peak activity."
    )

    if patterns:
        pattern_summary = "; ".join(
            f"{p['title']} [{', '.join(p['evidence_ids'])}]" for p in patterns
        )
        why_review = (
            f"Risk scored {risk['score']}/100 ({risk['level']}) based on documented rules: {pattern_summary}."
        )
    else:
        why_review = (
            f"Risk scored {risk['score']}/100 ({risk['level']}). No high-risk sequence rule fired; manual context review is recommended only if unexpected."
        )

    return {
        "mode": "demo_mode",
        "provider": "deterministic_evidence_engine",
        "disclaimer": (
            "Demo Mode active: this summary is generated deterministically from stored SQLite events "
            "(no external LLM API key configured). Confirmed facts are separated from rule-based interpretation."
        ),
        "headline": (
            f"Reconstructed sequence {incident_id} spans {len(cluster)} events "
            f"({start_ts} to {end_ts}) involving {', '.join(actors)}."
        ),
        "before_summary": before_text,
        "during_summary": during_text,
        "after_summary": after_text,
        "interpretation": why_review,
    }


def _try_gemini_summary(
    incident_id: str,
    cluster: List[Dict[str, Any]],
    patterns: List[Dict[str, Any]],
    risk: Dict[str, Any],
) -> Dict[str, Any] | None:
    """Optionally call Gemini REST API when configured in root `.env`."""
    settings = get_settings()
    if settings.is_demo_mode or settings.llm_provider.lower() != "gemini":
        return None
    if not settings.gemini_api_key.strip():
        return None

    evidence_lines = [
        f"- {ev['id']} | {ev['timestamp']} | actor={ev['actor']} | action={ev['action']} | target={ev['target']} | severity={ev['severity']}"
        for ev in cluster
    ]
    rule_lines = [
        f"- {p['title']} (evidence: {', '.join(p['evidence_ids'])})" for p in patterns
    ]
    prompt = (
        "You are ChronoGraph's forensic incident reconstruction assistant. "
        "ONLY use the confirmed evidence below. Never invent events, timestamps, users, files, or relationships. "
        "If data is insufficient, say so explicitly.\n\n"
        f"Incident ID: {incident_id}\n"
        f"Rule Risk: {risk['score']}/100 ({risk['level']})\n"
        "Confirmed Events:\n" + "\n".join(evidence_lines) + "\n\n"
        "Triggered Rules:\n" + ("\n".join(rule_lines) or "- None") + "\n\n"
        "Respond strictly as JSON with keys: headline, before_summary, during_summary, after_summary, interpretation. "
        "Cite exact event IDs in brackets."
    )

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.gemini_model}:generateContent?key={settings.gemini_api_key.strip()}"
    )
    try:
        with httpx.Client(timeout=15.0) as client:
            resp = client.post(
                url,
                json={"contents": [{"parts": [{"text": prompt}]}]},
            )
            resp.raise_for_status()
            data = resp.json()
            text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
            if text.startswith("```"):
                text = text.strip("`").lstrip("json").strip()
            parsed = json.loads(text)
            return {
                "mode": "llm_live",
                "provider": f"gemini:{settings.gemini_model}",
                "disclaimer": (
                    "Generated by Gemini using strictly retrieved SQLite evidence. "
                    "Verify all interpretations against the cited confirmed events."
                ),
                "headline": str(parsed.get("headline", "")),
                "before_summary": str(parsed.get("before_summary", "")),
                "during_summary": str(parsed.get("during_summary", "")),
                "after_summary": str(parsed.get("after_summary", "")),
                "interpretation": str(parsed.get("interpretation", "")),
            }
    except Exception:
        # Honest graceful fallback if Gemini API fails or returns unexpected output
        return None


def _build_incident_id(cluster: List[Dict[str, Any]], index: int) -> str:
    first_ts = cluster[0].get("timestamp", "")[:10].replace("-", "") or "UNKNOWN"
    return f"INC-{first_ts}-{index + 1:03d}"


def _serialize_incident(cluster: List[Dict[str, Any]], index: int, include_ai: bool = True) -> Dict[str, Any]:
    incident_id = _build_incident_id(cluster, index)
    entities = _extract_entities(cluster)
    patterns = _detect_suspicious_patterns(cluster)
    risk = _compute_risk(cluster, patterns)
    phases = _split_phases(cluster)
    graph = build_temporal_graph(cluster)
    confirmed_evidence = _build_confirmed_evidence(cluster)

    summary = (
        _try_gemini_summary(incident_id, cluster, patterns, risk)
        if include_ai
        else None
    ) or _build_demo_summary(incident_id, cluster, phases, patterns, risk)

    return {
        "incident_id": incident_id,
        "title": (
            patterns[-1]["title"]
            if patterns
            else f"Activity sequence involving {', '.join(entities['users']) or 'unknown actor'}"
        ),
        "start_time": cluster[0]["timestamp"],
        "end_time": cluster[-1]["timestamp"],
        "event_count": len(cluster),
        "is_synthetic": all(ev.get("is_synthetic", True) for ev in cluster),
        "risk": risk,
        "primary_actors": entities["users"],
        "entities": entities,
        "patterns": patterns,
        "phases": phases,
        "timeline": cluster,
        "confirmed_evidence": confirmed_evidence,
        "summary": summary,
        "graph": {
            "backend": graph["backend"],
            "node_count": graph["node_count"],
            "edge_count": graph["edge_count"],
            "temporal_edges": [e for e in graph["edges"] if e["relation"] in ("FOLLOWED_BY", "TRIGGERED")],
        },
    }


def list_reconstructed_incidents(events: List[Dict[str, Any]]) -> Dict[str, Any]:
    settings = get_settings()
    clusters = _cluster_events(events)
    items = [_serialize_incident(cluster, i, include_ai=False) for i, cluster in enumerate(clusters)]
    return {
        "demo_mode": settings.is_demo_mode,
        "graph_backend": "local_sqlite_fallback",
        "total_events_analyzed": len(events),
        "incident_count": len(items),
        "items": items,
    }


def get_reconstructed_incident(events: List[Dict[str, Any]], incident_id: str) -> Dict[str, Any] | None:
    clusters = _cluster_events(events)
    for i, cluster in enumerate(clusters):
        if _build_incident_id(cluster, i) == incident_id:
            return _serialize_incident(cluster, i, include_ai=True)
    return None
