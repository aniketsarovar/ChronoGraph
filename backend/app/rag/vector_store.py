"""Persistent ChromaDB vector store with transparent lexical fallback.

Indexes stored SQLite forensic events (and later uploaded evidence documents)
for semantic retrieval. Always reports the active backend honestly.
"""

from collections import Counter
import math
import re
from typing import Any, Dict, List, Tuple

from app.core.config import get_settings

_TOKEN_RE = re.compile(r"[a-z0-9_./:-]+")


def _event_to_text(ev: Dict[str, Any]) -> str:
    meta = ev.get("metadata") or {}
    meta_text = " ".join(f"{k}={v}" for k, v in meta.items())
    return (
        f"Event {ev['id']} at {ev['timestamp']}. "
        f"Type: {ev['event_type']}. Severity: {ev['severity']}. "
        f"Actor: {ev['actor']} performed {ev['action']} on {ev['target']}. "
        f"Device: {ev.get('device') or 'unknown'}. "
        f"IP: {ev.get('ip_address') or 'unknown'}. "
        f"Application: {ev.get('application') or 'unknown'}. "
        f"{meta_text}"
    ).strip()


def _tokenize(text: str) -> List[str]:
    return [tok for tok in _TOKEN_RE.findall(text.lower()) if len(tok) >= 2]


def _lexical_score(query: str, text: str) -> float:
    q_tokens = _tokenize(query)
    d_tokens = _tokenize(text)
    if not q_tokens or not d_tokens:
        return 0.0
    q_counts = Counter(q_tokens)
    d_counts = Counter(d_tokens)
    dot = sum(q_counts[t] * d_counts[t] for t in q_counts if t in d_counts)
    if dot == 0:
        return 0.0
    q_norm = math.sqrt(sum(v * v for v in q_counts.values()))
    d_norm = math.sqrt(sum(v * v for v in d_counts.values()))
    return dot / (q_norm * d_norm)


def _get_chroma_collection():
    """Return a persistent ChromaDB collection or None if unavailable."""
    settings = get_settings()
    try:
        import chromadb  # type: ignore[import-not-found]

        persist_dir = settings.resolved_chroma_path
        persist_dir.mkdir(parents=True, exist_ok=True)
        client = chromadb.PersistentClient(path=str(persist_dir))
        collection = client.get_or_create_collection(
            name=settings.chroma_collection_name,
            metadata={"hnsw:space": "cosine"},
        )
        return collection
    except Exception:
        return None


def get_vector_status() -> Dict[str, Any]:
    collection = _get_chroma_collection()
    if collection is not None:
        try:
            count = int(collection.count())
            return {
                "backend": "chromadb",
                "status": "connected",
                "collection": get_settings().chroma_collection_name,
                "indexed_items": count,
            }
        except Exception:
            pass
    return {
        "backend": "local_lexical_fallback",
        "status": "fallback_active",
        "collection": get_settings().chroma_collection_name,
        "indexed_items": 0,
    }


def index_events(events: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Upsert SQLite event summaries into ChromaDB (if available)."""
    if not events:
        return {
            "backend": get_vector_status()["backend"],
            "indexed": 0,
            "total_indexed": get_vector_status()["indexed_items"],
        }

    collection = _get_chroma_collection()
    if collection is None:
        return {
            "backend": "local_lexical_fallback",
            "indexed": len(events),
            "total_indexed": len(events),
        }

    ids = [f"evt::{ev['id']}" for ev in events]
    documents = [_event_to_text(ev) for ev in events]
    metadatas = [
        {
            "source_type": "event",
            "event_id": ev["id"],
            "timestamp": ev["timestamp"],
            "event_type": ev["event_type"],
            "actor": ev["actor"],
            "severity": ev["severity"],
            "is_synthetic": bool(ev.get("is_synthetic", True)),
        }
        for ev in events
    ]
    collection.upsert(ids=ids, documents=documents, metadatas=metadatas)
    return {
        "backend": "chromadb",
        "indexed": len(events),
        "total_indexed": int(collection.count()),
    }


def search_events(
    question: str,
    events: List[Dict[str, Any]],
    top_k: int = 6,
) -> Tuple[List[Dict[str, Any]], str]:
    """Retrieve relevant event IDs using ChromaDB when indexed, else lexical cosine."""
    if not events:
        return [], get_vector_status()["backend"]

    by_id = {ev["id"]: ev for ev in events}
    collection = _get_chroma_collection()

    if collection is not None:
        try:
            count = int(collection.count())
            if count > 0:
                res = collection.query(
                    query_texts=[question],
                    n_results=min(top_k, count),
                )
                metadatas = (res.get("metadatas") or [[]])[0]
                distances = (res.get("distances") or [[]])[0]
                matched: List[Dict[str, Any]] = []
                for idx, meta in enumerate(metadatas):
                    ev_id = meta.get("event_id") if isinstance(meta, dict) else None
                    if not ev_id or ev_id not in by_id:
                        continue
                    dist = float(distances[idx]) if idx < len(distances) else 1.0
                    # Cosine distance in ChromaDB is ~[0, 2]; convert to similarity score
                    score = max(0.0, 1.0 - dist)
                    matched.append({"event": by_id[ev_id], "score": round(score, 3), "source": "chromadb"})
                if matched:
                    return matched, "chromadb"
        except Exception:
            pass

    # Honest lexical cosine fallback (never invents records)
    scored: List[Tuple[float, Dict[str, Any]]] = []
    for ev in events:
        score = _lexical_score(question, _event_to_text(ev))
        if score > 0:
            scored.append((score, ev))
    scored.sort(key=lambda item: item[0], reverse=True)
    results = [
        {"event": ev, "score": round(score, 3), "source": "local_lexical_fallback"}
        for score, ev in scored[:top_k]
    ]
    return results, "local_lexical_fallback"
