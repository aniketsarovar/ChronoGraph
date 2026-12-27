"""Graph adapter supporting Neo4j configuration with local SQLite fallback.

Until Neo4j (AuraDB Free / Desktop / Docker) is configured in `.env`, this
adapter builds an identical node/edge temporal graph directly from stored
SQLite events — including `FOLLOWED_BY` chronological edges.
"""

from datetime import datetime
from typing import Any, Dict, List

from app.core.config import get_settings


def neo4j_is_configured() -> bool:
    settings = get_settings()
    pw = settings.neo4j_password.strip()
    return bool(
        settings.neo4j_uri.strip()
        and settings.neo4j_username.strip()
        and pw
        and pw != "replace-with-neo4j-password"
    )


def _parse_iso(ts: str) -> datetime | None:
    try:
        return datetime.fromisoformat(ts.replace("Z", "+00:00"))
    except ValueError:
        return None


def build_temporal_graph(events: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Construct nodes and edges (including FOLLOWED_BY) from event rows."""
    sorted_events = sorted(events, key=lambda e: e.get("timestamp", ""))
    nodes: Dict[str, Dict[str, Any]] = {}
    edges: List[Dict[str, Any]] = []

    def add_node(node_id: str, node_type: str, label: str, meta: Dict[str, Any] | None = None):
        if node_id not in nodes:
            nodes[node_id] = {
                "id": node_id,
                "type": node_type,
                "label": label,
                "meta": meta or {},
            }

    prev_event: Dict[str, Any] | None = None
    last_by_actor: Dict[str, Dict[str, Any]] = {}

    for ev in sorted_events:
        ev_id = ev["id"]
        ev_node = f"event:{ev_id}"
        add_node(
            ev_node,
            "Event",
            ev_id,
            {
                "timestamp": ev.get("timestamp"),
                "action": ev.get("action"),
                "event_type": ev.get("event_type"),
                "severity": ev.get("severity"),
            },
        )

        actor = ev.get("actor")
        if actor:
            actor_node = f"user:{actor}"
            add_node(actor_node, "User", actor)
            edges.append(
                {
                    "id": f"{actor_node}->PERFORMED->{ev_node}",
                    "source": actor_node,
                    "target": ev_node,
                    "relation": "PERFORMED",
                }
            )

        target = ev.get("target")
        if target:
            target_type = "File" if "/" in target or target.endswith((".pdf", ".zip", ".csv", ".json", ".txt")) else "Resource"
            target_node = f"target:{target}"
            add_node(target_node, target_type, target)
            edges.append(
                {
                    "id": f"{ev_node}->ACCESSED->{target_node}",
                    "source": ev_node,
                    "target": target_node,
                    "relation": "ACCESSED",
                }
            )

        device = ev.get("device")
        if device:
            dev_node = f"device:{device}"
            add_node(dev_node, "Device", device)
            edges.append(
                {
                    "id": f"{ev_node}->EXECUTED_ON->{dev_node}",
                    "source": ev_node,
                    "target": dev_node,
                    "relation": "EXECUTED_ON",
                }
            )

        ip_addr = ev.get("ip_address")
        if ip_addr:
            ip_node = f"ip:{ip_addr}"
            add_node(ip_node, "IPAddress", ip_addr)
            edges.append(
                {
                    "id": f"{ev_node}->ORIGINATED_FROM->{ip_node}",
                    "source": ev_node,
                    "target": ip_node,
                    "relation": "ORIGINATED_FROM",
                }
            )

        app = ev.get("application")
        if app:
            app_node = f"app:{app}"
            add_node(app_node, "Application", app)
            edges.append(
                {
                    "id": f"{ev_node}->USED_APP->{app_node}",
                    "source": ev_node,
                    "target": app_node,
                    "relation": "USED_APP",
                }
            )

        # Temporal FOLLOWED_BY edge in chronological order
        anchor = last_by_actor.get(actor) if actor else prev_event
        if anchor is None and prev_event is not None:
            anchor = prev_event
        if anchor is not None and anchor["id"] != ev_id:
            t1 = _parse_iso(anchor.get("timestamp", ""))
            t2 = _parse_iso(ev.get("timestamp", ""))
            delta_s = int((t2 - t1).total_seconds()) if (t1 and t2) else None
            edges.append(
                {
                    "id": f"event:{anchor['id']}->FOLLOWED_BY->{ev_node}",
                    "source": f"event:{anchor['id']}",
                    "target": ev_node,
                    "relation": "FOLLOWED_BY",
                    "delta_seconds": delta_s,
                }
            )

        # Cross-actor link when a DLP alert / SOAR action explicitly references another event
        meta = ev.get("metadata") or {}
        related_id = meta.get("related_event_id") or meta.get("triggered_by_alert")
        if related_id:
            edges.append(
                {
                    "id": f"event:{related_id}->TRIGGERED->{ev_node}",
                    "source": f"event:{related_id}",
                    "target": ev_node,
                    "relation": "TRIGGERED",
                }
            )

        if actor:
            last_by_actor[actor] = ev
        prev_event = ev

    return {
        "backend": "neo4j_configured_local_fallback" if neo4j_is_configured() else "local_sqlite_fallback",
        "node_count": len(nodes),
        "edge_count": len(edges),
        "nodes": list(nodes.values()),
        "edges": edges,
    }
