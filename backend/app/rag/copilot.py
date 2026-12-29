"""Feature 3 — Evidence-Grounded AI Investigation Copilot (Temporal GraphRAG).

Combines:
1. Graph Retrieval (entity match + FOLLOWED_BY / TRIGGERED temporal neighbors)
2. Vector Retrieval (ChromaDB when indexed, transparent lexical fallback otherwise)
3. Canonical SQLite event hydration
4. Deterministic Demo Mode answer synthesis (or optional Gemini API when configured)

Never invents events, timestamps, users, files, or relationships.
"""

import re
from typing import Any, Dict, List, Set

import httpx

from app.core.config import get_settings
from app.graph.adapter import build_temporal_graph
from app.rag.vector_store import search_events
from app.services.reconstruction_service import _detect_suspicious_patterns

_STOPWORDS = {
    "the", "and", "for", "with", "that", "this", "from", "what", "who", "when",
    "where", "which", "why", "show", "tell", "give", "all", "are", "was", "were",
    "did", "does", "happened", "before", "after", "about", "into", "related",
    "activity", "activities", "event", "events", "file", "files", "user", "users",
    "device", "devices", "address", "addresses", "connected", "marked", "suspicious",
    "summarize", "summary", "investigation", "evidence", "supports", "conclusion",
    "accessed", "downloaded", "shared", "have", "been", "list", "find", "please",
    "can", "you", "me", "my", "our", "its", "their", "any", "there", "here",
}

_SUMMARY_TERMS = ("summarize", "summary", "overview", "complete sequence", "full timeline", "incident")
_BEFORE_TERMS = ("before", "prior", "preceded", "earlier")
_AFTER_TERMS = ("after", "following", "next", "subsequent", "later")
_DEVICE_TERMS = ("device", "devices", "laptop", "host", "machine")
_IP_TERMS = ("ip", "address", "10.", "192.168.", "198.51.", "203.0.")
_SUSPICIOUS_TERMS = ("suspicious", "flagged", "risk", "why", "alert", "evidence", "support", "conclusion")

_TOKEN_RE = re.compile(r"[a-zA-Z0-9_./:-]+")


def _extract_query_terms(question: str) -> List[str]:
    terms: List[str] = []
    for raw in _TOKEN_RE.findall(question.lower()):
        cleaned = raw.strip("?.!,;:\"'()")
        if len(cleaned) < 2 or cleaned in _STOPWORDS:
            continue
        terms.append(cleaned)
    return terms


def _event_matches_term(ev: Dict[str, Any], term: str) -> bool:
    haystack = " ".join(
        str(x or "")
        for x in (
            ev.get("id"),
            ev.get("actor"),
            ev.get("action"),
            ev.get("target"),
            ev.get("device"),
            ev.get("ip_address"),
            ev.get("application"),
            ev.get("event_type"),
            ev.get("severity"),
            ev.get("metadata"),
        )
    ).lower()
    return term in haystack


def _has_explicit_entity_match(
    events: List[Dict[str, Any]],
    question: str,
) -> List[Dict[str, Any]]:
    terms = _extract_query_terms(question)
    if not terms:
        return []
    matched: List[Dict[str, Any]] = []
    for ev in events:
        if any(_event_matches_term(ev, t) for t in terms):
            matched.append(ev)
    return matched


def _expand_temporal_neighbors(
    seed_ids: Set[str],
    graph: Dict[str, Any],
    direction: str = "both",
) -> Set[str]:
    expanded = set(seed_ids)
    for edge in graph.get("edges", []):
        rel = edge.get("relation")
        if rel not in ("FOLLOWED_BY", "TRIGGERED"):
            continue
        src = edge.get("source", "").replace("event:", "")
        dst = edge.get("target", "").replace("event:", "")
        if direction in ("both", "before") and dst in seed_ids and src:
            expanded.add(src)
        if direction in ("both", "after") and src in seed_ids and dst:
            expanded.add(dst)
    return expanded


def _collect_entities(events: List[Dict[str, Any]]) -> Dict[str, List[str]]:
    users: Set[str] = set()
    devices: Set[str] = set()
    ips: Set[str] = set()
    targets: Set[str] = set()
    apps: Set[str] = set()

    for ev in events:
        if ev.get("actor"):
            users.add(ev["actor"])
        if ev.get("device"):
            devices.add(ev["device"])
        if ev.get("ip_address"):
            ips.add(ev["ip_address"])
        if ev.get("target"):
            targets.add(ev["target"])
        if ev.get("application"):
            apps.add(ev["application"])

    return {
        "users": sorted(users),
        "devices": sorted(devices),
        "ip_addresses": sorted(ips),
        "targets": sorted(targets),
        "applications": sorted(apps),
    }


def _build_citations(events: List[Dict[str, Any]], source_map: Dict[str, str]) -> List[Dict[str, Any]]:
    return [
        {
            "event_id": ev["id"],
            "timestamp": ev["timestamp"],
            "actor": ev["actor"],
            "action": ev["action"],
            "target": ev["target"],
            "severity": ev["severity"],
            "source": source_map.get(ev["id"], "sqlite:events"),
            "is_synthetic": bool(ev.get("is_synthetic", True)),
        }
        for ev in events
    ]


def _synthesize_demo_answer(
    question: str,
    retrieved: List[Dict[str, Any]],
    direct_matches: List[Dict[str, Any]],
    entities: Dict[str, List[str]],
    graph_backend: str,
    vector_backend: str,
) -> str:
    q = question.lower()
    ordered = sorted(retrieved, key=lambda e: (e["timestamp"], e["id"]))

    if any(k in q for k in _SUMMARY_TERMS):
        patterns = _detect_suspicious_patterns(ordered)
        lines = [
            f"Based on {len(ordered)} confirmed stored event(s) ({ordered[0]['timestamp']} to {ordered[-1]['timestamp']}):",
            f"- Actors involved: {', '.join(entities['users']) or 'none recorded'}.",
            f"- Devices: {', '.join(entities['devices']) or 'none recorded'}.",
            f"- IP addresses: {', '.join(entities['ip_addresses']) or 'none recorded'}.",
            f"- First event: {ordered[0]['id']} ({ordered[0]['actor']} → {ordered[0]['action']}).",
            f"- Latest event: {ordered[-1]['id']} ({ordered[-1]['actor']} → {ordered[-1]['action']}).",
        ]
        if patterns:
            lines.append(
                "- Flagged sequence rules: "
                + "; ".join(f"{p['title']} [{', '.join(p['evidence_ids'])}]" for p in patterns)
                + "."
            )
        lines.append(
            f"(Demo Mode · graph={graph_backend}, vector={vector_backend}. All facts above cite stored SQLite records only.)"
        )
        return "\n".join(lines)

    if any(k in q for k in _BEFORE_TERMS) and direct_matches:
        anchor = sorted(direct_matches, key=lambda e: e["timestamp"])[0]
        before = [e for e in ordered if e["timestamp"] < anchor["timestamp"]]
        if not before:
            return (
                f"No events were recorded before {anchor['id']} ({anchor['timestamp']}) in the current graph window."
            )
        steps = [
            f"- {e['id']} ({e['timestamp']}): {e['actor']} performed {e['action']} on {e['target']}"
            for e in before[-6:]
        ]
        return (
            f"Before {anchor['id']} ({anchor['action']} at {anchor['timestamp']}), "
            f"confirmed logs show:\n" + "\n".join(steps)
        )

    if any(k in q for k in _AFTER_TERMS) and direct_matches:
        anchor = sorted(direct_matches, key=lambda e: e["timestamp"])[-1]
        after = [e for e in ordered if e["timestamp"] > anchor["timestamp"]]
        if not after:
            return (
                f"No subsequent events were recorded after {anchor['id']} ({anchor['timestamp']}) in the current graph window."
            )
        steps = [
            f"- {e['id']} ({e['timestamp']}): {e['actor']} performed {e['action']} on {e['target']}"
            for e in after[:6]
        ]
        return (
            f"After {anchor['id']} ({anchor['action']} at {anchor['timestamp']}), "
            f"confirmed logs show:\n" + "\n".join(steps)
        )

    if any(k in q for k in _DEVICE_TERMS):
        if not entities["devices"]:
            return "No device identifiers are recorded in the matching events."
        return (
            f"Confirmed connected device(s) across {len(ordered)} matching event(s): "
            f"{', '.join(entities['devices'])}. "
            f"Associated actors: {', '.join(entities['users']) or 'unknown'}. "
            f"Referenced event IDs: {', '.join(e['id'] for e in ordered[:8])}."
        )

    if any(k in q for k in _SUSPICIOUS_TERMS):
        patterns = _detect_suspicious_patterns(ordered)
        if not patterns:
            return (
                f"No high-risk sequence rule fired for the {len(ordered)} matched event(s) "
                f"({', '.join(e['id'] for e in ordered[:6])}). Available evidence does not mark this activity as suspicious under current documented rules."
            )
        bullet_lines = [
            f"- {p['title']} (severity={p['severity']}, evidence: {', '.join(p['evidence_ids'])})"
            for p in patterns
        ]
        return (
            "This activity was flagged based on the following transparent rules:\n"
            + "\n".join(bullet_lines)
        )

    # Default evidence-grounded answer
    focus = direct_matches if direct_matches else ordered
    lines = [
        f"Found {len(focus)} confirmed matching event(s) in ChronoGraph:",
    ]
    for ev in focus[:6]:
        lines.append(
            f"- {ev['id']} ({ev['timestamp']}): {ev['actor']} performed {ev['action']} on {ev['target']}"
            + (f" via {ev['device']}" if ev.get("device") else "")
            + (f" from {ev['ip_address']}" if ev.get("ip_address") else "")
        )
    if len(ordered) > len(focus):
        neighbor_ids = [e["id"] for e in ordered if e["id"] not in {d["id"] for d in focus}]
        lines.append(f"Connected temporal neighbors (FOLLOWED_BY): {', '.join(neighbor_ids[:6])}.")
    return "\n".join(lines)


def _try_gemini_answer(
    question: str,
    citations: List[Dict[str, Any]],
    history: List[Dict[str, str]],
) -> str | None:
    settings = get_settings()
    if settings.is_demo_mode or settings.llm_provider.lower() != "gemini":
        return None
    if not settings.gemini_api_key.strip():
        return None

    evidence_text = "\n".join(
        f"- {c['event_id']} | {c['timestamp']} | actor={c['actor']} | action={c['action']} | target={c['target']} | severity={c['severity']}"
        for c in citations
    )
    history_text = "\n".join(
        f"{m['role'].upper()}: {m['content'][:400]}" for m in history[-6:]
    )
    prompt = (
        "You are ChronoGraph's AI Investigation Copilot. "
        "STRICT RULES: Answer ONLY using the confirmed retrieved evidence below. "
        "Never invent event IDs, timestamps, users, files, IPs, or relationships. "
        "Always cite exact event IDs in brackets. If evidence is insufficient, say so clearly.\n\n"
        f"Conversation Context:\n{history_text or '(none)'}\n\n"
        f"Retrieved Evidence:\n{evidence_text}\n\n"
        f"Investigator Question: {question}"
    )

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.gemini_model}:generateContent?key={settings.gemini_api_key.strip()}"
    )
    try:
        with httpx.Client(timeout=15.0) as client:
            resp = client.post(url, json={"contents": [{"parts": [{"text": prompt}]}]})
            resp.raise_for_status()
            data = resp.json()
            text = data["candidates"][0]["content"]["parts"][0]["text"].strip()
            return text or None
    except Exception:
        return None


def answer_question(
    *,
    question: str,
    events: List[Dict[str, Any]],
    history: List[Dict[str, str]] | None = None,
) -> Dict[str, Any]:
    """Run hybrid GraphRAG retrieval and return an evidence-cited answer."""
    settings = get_settings()
    history = history or []

    if not events:
        return {
            "answer": (
                "Insufficient evidence: there are no forensic events stored in SQLite yet. "
                "Load the synthetic sample dataset (or ingest real logs) before asking investigation questions. "
                "ChronoGraph never invents events or timestamps."
            ),
            "mode": "demo_mode" if settings.is_demo_mode else "insufficient_evidence",
            "insufficient_evidence": True,
            "citations": [],
            "entities": {"users": [], "devices": [], "ip_addresses": [], "targets": [], "applications": []},
            "retrieval": {"graph_backend": "local_sqlite_fallback", "vector_backend": "none", "matched_count": 0},
        }

    # Combine current question with last user follow-up entity hint when question is short/referential
    enriched_query = question
    q_lower = question.lower()
    is_followup = any(p in q_lower for p in ("this ", "that ", "it ", "him ", "her ", "they "))
    if is_followup and history:
        last_user = next((m["content"] for m in reversed(history) if m["role"] == "user"), "")
        if last_user:
            enriched_query = f"{question} {last_user}"

    # 1. Graph retrieval (direct entity/ID matches)
    graph = build_temporal_graph(events)
    is_global_summary = any(k in q_lower for k in _SUMMARY_TERMS)
    direct_matches = events[:] if is_global_summary else _has_explicit_entity_match(events, enriched_query)

    # 2. Vector / semantic retrieval
    vector_hits, vector_backend = search_events(enriched_query, events, top_k=6)

    # Require genuine match when question asks about specific terms that don't exist
    source_map: Dict[str, str] = {}
    selected_ids: Set[str] = set()

    for ev in direct_matches:
        selected_ids.add(ev["id"])
        source_map[ev["id"]] = "graph+sqlite"

    for hit in vector_hits:
        ev_id = hit["event"]["id"]
        # Only add vector hits automatically when we either have a decent similarity score OR a global summary
        if is_global_summary or hit["score"] >= 0.25 or direct_matches:
            if hit["score"] >= 0.25 or is_global_summary:
                selected_ids.add(ev_id)
                source_map[ev_id] = (
                    f"{source_map[ev_id]}+{hit['source']}"
                    if ev_id in source_map
                    else hit["source"]
                )

    # Honest refusal when no event actually matches the query
    if not selected_ids:
        return {
            "answer": (
                f"Insufficient evidence: I could not find any stored events, entities, or vector matches "
                f"supporting '{question}'. ChronoGraph does not invent missing events, users, timestamps, or relationships."
            ),
            "mode": "demo_mode" if settings.is_demo_mode else "llm_live",
            "insufficient_evidence": True,
            "citations": [],
            "entities": {"users": [], "devices": [], "ip_addresses": [], "targets": [], "applications": []},
            "retrieval": {
                "graph_backend": graph["backend"],
                "vector_backend": vector_backend,
                "matched_count": 0,
            },
        }

    # 3. Expand temporal FOLLOWED_BY neighbors (before / after / both)
    if not is_global_summary:
        direction = "both"
        if any(k in q_lower for k in _BEFORE_TERMS):
            direction = "before"
        elif any(k in q_lower for k in _AFTER_TERMS):
            direction = "after"
        expanded_ids = _expand_temporal_neighbors(selected_ids, graph, direction=direction)
        for ev_id in expanded_ids:
            if ev_id not in source_map:
                source_map[ev_id] = "temporal_graph_neighbor"
        selected_ids = expanded_ids

    by_id = {ev["id"]: ev for ev in events}
    retrieved = sorted(
        [by_id[eid] for eid in selected_ids if eid in by_id],
        key=lambda e: (e["timestamp"], e["id"]),
    )

    entities = _collect_entities(retrieved)
    citations = _build_citations(retrieved, source_map)

    llm_answer = _try_gemini_answer(question, citations, history)
    if llm_answer:
        answer_text = llm_answer
        mode = "llm_live"
    else:
        answer_text = _synthesize_demo_answer(
            question,
            retrieved,
            direct_matches,
            entities,
            graph["backend"],
            vector_backend,
        )
        mode = "demo_mode"

    return {
        "answer": answer_text,
        "mode": mode,
        "insufficient_evidence": False,
        "citations": citations,
        "entities": entities,
        "retrieval": {
            "graph_backend": graph["backend"],
            "vector_backend": vector_backend,
            "matched_count": len(retrieved),
        },
    }
