import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BotMessageSquare,
  Database,
  FlaskConical,
  GitBranch,
  Layers,
  Loader2,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { StatusBadge } from '../components/StatusBadge';

const SUGGESTED_QUESTIONS = [
  'Who accessed Q4_vendor_contracts.pdf?',
  'What happened before EVT-1007?',
  'Which devices are connected to a.kulkarni?',
  'Show all activities related to 10.20.4.15',
  'Why was this activity marked suspicious?',
  'Summarize this investigation',
  'Which evidence supports this conclusion?',
];

function formatUtc(iso) {
  if (!iso) return '—';
  return `${iso.slice(0, 10)} ${iso.slice(11, 19)} UTC`;
}

function EntityPills({ entities }) {
  if (!entities) return null;
  const groups = [
    { label: 'Users', items: entities.users },
    { label: 'Devices', items: entities.devices },
    { label: 'IPs', items: entities.ip_addresses },
    { label: 'Apps', items: entities.applications },
  ].filter((g) => g.items && g.items.length > 0);

  if (groups.length === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap gap-1.5">
      {groups.map((g) =>
        g.items.slice(0, 4).map((val) => (
          <span
            key={`${g.label}-${val}`}
            className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[10px] text-muted-foreground"
          >
            <strong className="text-foreground">{g.label}:</strong> {val}
          </span>
        ))
      )}
    </div>
  );
}

export function CopilotPage() {
  const { isAuthenticated } = useAuth();
  const [status, setStatus] = useState(null);
  const [investigations, setInvestigations] = useState([]);
  const [selectedInvestigation, setSelectedInvestigation] = useState('');
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [messages, setMessages] = useState([]);

  const [input, setInput] = useState('');
  const [asking, setAsking] = useState(false);
  const [indexing, setIndexing] = useState(false);
  const [seeding, setSeeding] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const bottomRef = useRef(null);

  const loadMeta = useCallback(async () => {
    try {
      const [st, inv, sess] = await Promise.all([
        api.copilotStatus(),
        api.copilotInvestigations(),
        api.copilotSessions(selectedInvestigation),
      ]);
      setStatus(st);
      setInvestigations(inv.items || []);
      setSessions(sess.items || []);
    } catch (err) {
      setError(err.message || 'Failed to load AI Copilot status.');
    }
  }, [selectedInvestigation]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, asking]);

  const openSession = async (sessionId) => {
    setError('');
    try {
      const data = await api.copilotGetSession(sessionId);
      setActiveSessionId(sessionId);
      setMessages(data.messages || []);
    } catch (err) {
      setError(err.message || 'Failed to load chat session.');
    }
  };

  const handleNewSession = async () => {
    if (!isAuthenticated) {
      setActiveSessionId(null);
      setMessages([]);
      return;
    }
    setError('');
    try {
      const created = await api.copilotCreateSession({
        title: `Investigation Chat ${sessions.length + 1}`,
        investigation_id: selectedInvestigation || undefined,
      });
      setSessions((prev) => [created, ...prev]);
      setActiveSessionId(created.id);
      setMessages([]);
    } catch (err) {
      setError(err.message || 'Failed to create session.');
    }
  };

  const handleDeleteSession = async (sessionId, e) => {
    e.stopPropagation();
    setError('');
    try {
      await api.copilotDeleteSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (activeSessionId === sessionId) {
        setActiveSessionId(null);
        setMessages([]);
      }
    } catch (err) {
      setError(err.message || 'Failed to delete session.');
    }
  };

  const handleIndexVectors = async () => {
    setIndexing(true);
    setError('');
    setNotice('');
    try {
      const res = await api.copilotIndex();
      setNotice(
        `Indexed ${res.indexed} events into ${res.backend} (${res.total_indexed} total vectors).`
      );
      await loadMeta();
    } catch (err) {
      setError(err.message || 'Failed to index events into vector store.');
    } finally {
      setIndexing(false);
    }
  };

  const handleSeed = async () => {
    setSeeding(true);
    setError('');
    setNotice('');
    try {
      const res = await api.seedEvents();
      setNotice(
        `Seeded ${res.inserted} synthetic events (${res.skipped_duplicates} skipped).`
      );
      await loadMeta();
    } catch (err) {
      setError(err.message || 'Failed to seed sample dataset.');
    } finally {
      setSeeding(false);
    }
  };

  const submitQuestion = async (rawQuestion) => {
    const question = (rawQuestion ?? input).trim();
    if (question.length < 2 || asking) return;
    setError('');
    setNotice('');
    setAsking(true);
    setInput('');

    let sessionIdToUse = activeSessionId;
    if (!sessionIdToUse && isAuthenticated) {
      try {
        const created = await api.copilotCreateSession({
          title: question.slice(0, 48),
          investigation_id: selectedInvestigation || undefined,
        });
        sessionIdToUse = created.id;
        setActiveSessionId(created.id);
        setSessions((prev) => [created, ...prev]);
      } catch {
        // Fall back to stateless ask if session creation fails
      }
    }

    const tempUserMsg = {
      id: `tmp-u-${Date.now()}`,
      role: 'user',
      content: question,
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const res = await api.copilotAsk({
        question,
        session_id: sessionIdToUse || undefined,
        investigation_id: selectedInvestigation || undefined,
      });

      const assistantMsg = {
        id: `tmp-a-${Date.now()}`,
        role: 'assistant',
        content: res.answer,
        mode: res.mode,
        insufficient_evidence: res.insufficient_evidence,
        citations: res.citations || [],
        entities: res.entities || {},
        retrieval: res.retrieval,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      if (sessionIdToUse) {
        loadMeta();
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `tmp-err-${Date.now()}`,
          role: 'assistant',
          content: err.message || 'Failed to query AI Copilot.',
          insufficient_evidence: true,
          citations: [],
        },
      ]);
    } finally {
      setAsking(false);
    }
  };

  const vectorInfo = status?.vector_store;

  return (
    <div className="space-y-5">
      {/* Status Banner */}
      <section className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge variant="warning" icon={FlaskConical}>
              {status?.demo_mode === false
                ? `Live AI (${status.llm_provider})`
                : 'Demo Mode (Deterministic GraphRAG)'}
            </StatusBadge>
            <StatusBadge variant="info" icon={Layers}>
              Vector: {vectorInfo?.backend || 'checking…'} ({vectorInfo?.indexed_items ?? 0})
            </StatusBadge>
            <StatusBadge variant="neutral" icon={GitBranch}>
              Graph: local fallback
            </StatusBadge>
          </div>
          <p className="text-sm text-muted-foreground">
            Answers combine temporal graph neighbors, vector retrieval, and exact SQLite
            event rows — never inventing missing events or relationships.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2">
          {isAuthenticated ? (
            <>
              <button
                type="button"
                onClick={handleSeed}
                disabled={seeding}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground hover:bg-foreground/10 disabled:opacity-60 cursor-pointer"
              >
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
                {seeding ? 'Seeding…' : 'Seed Sample'}
              </button>
              <button
                type="button"
                onClick={handleIndexVectors}
                disabled={indexing}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-500 disabled:opacity-60 cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {indexing ? 'Indexing…' : 'Index Vectors'}
              </button>
            </>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-500"
            >
              Sign In for History & Indexing
            </Link>
          )}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
        >
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          {notice}
        </div>
      )}

      <div className="grid gap-5 lg:grid-cols-12">
        {/* Session History Sidebar */}
        <aside className="space-y-4 rounded-xl border border-border bg-card p-4 lg:col-span-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Conversations
            </h2>
            <button
              type="button"
              onClick={handleNewSession}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-muted px-2 py-1 text-[11px] font-medium text-foreground hover:bg-foreground/10 cursor-pointer"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              New
            </button>
          </div>

          {investigations.length > 0 && (
            <div className="space-y-1">
              <label
                htmlFor="copilot-investigation"
                className="block text-[11px] text-muted-foreground"
              >
                Scope to Investigation
              </label>
              <select
                id="copilot-investigation"
                value={selectedInvestigation}
                onChange={(e) => setSelectedInvestigation(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-sky-500"
              >
                <option value="">All stored events</option>
                {investigations.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5 max-h-[420px] overflow-y-auto">
            {sessions.length === 0 ? (
              <p className="text-xs text-muted-foreground py-3">
                {isAuthenticated
                  ? 'No saved conversations yet. Ask a question to start one.'
                  : 'Sign in to save conversation history across sessions.'}
              </p>
            ) : (
              sessions.map((sess) => {
                const active = sess.id === activeSessionId;
                return (
                  <button
                    key={sess.id}
                    type="button"
                    onClick={() => openSession(sess.id)}
                    className={`group flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                      active
                        ? 'border-sky-500/50 bg-sky-500/10 text-foreground'
                        : 'border-transparent hover:border-border hover:bg-muted/60 text-muted-foreground'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{sess.title}</p>
                      <p className="font-mono text-[10px] text-muted-foreground">
                        {sess.message_count} msgs
                      </p>
                    </div>
                    {isAuthenticated && (
                      <Trash2
                        onClick={(e) => handleDeleteSession(sess.id, e)}
                        className="h-3.5 w-3.5 shrink-0 opacity-50 hover:text-rose-500 hover:opacity-100"
                        aria-label="Delete conversation"
                      />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Main Chat Panel */}
        <section className="flex flex-col rounded-xl border border-border bg-card lg:col-span-9 min-h-[540px]">
          <div className="flex-1 space-y-4 overflow-y-auto p-5 max-h-[540px]">
            {messages.length === 0 && (
              <div className="space-y-5 py-6">
                <div className="flex flex-col items-center text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-sky-500/10 text-sky-500">
                    <BotMessageSquare className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h2 className="mt-3 text-lg font-semibold">
                    AI Investigation Copilot
                  </h2>
                  <p className="mt-1 max-w-md text-xs leading-relaxed text-muted-foreground">
                    Ask natural-language forensic questions. Every answer cites retrieved
                    event IDs and timestamps, and explicitly refuses to guess when evidence
                    is missing.
                  </p>
                </div>

                <div className="grid gap-2 sm:grid-cols-2">
                  {SUGGESTED_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => submitQuestion(q)}
                      className="rounded-lg border border-border bg-muted/40 px-3 py-2.5 text-left text-xs text-foreground transition-colors hover:border-sky-500/40 hover:bg-sky-500/5 cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl border p-4 text-sm ${
                    msg.role === 'user'
                      ? 'border-sky-500/30 bg-sky-600 text-white'
                      : msg.insufficient_evidence
                        ? 'border-amber-500/35 bg-amber-500/10 text-foreground'
                        : 'border-border bg-muted/40 text-foreground'
                  }`}
                >
                  {msg.role === 'assistant' && msg.insufficient_evidence && (
                    <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-700 dark:text-amber-300">
                      <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Insufficient Evidence</span>
                    </div>
                  )}

                  <p className="whitespace-pre-line leading-relaxed">{msg.content}</p>

                  {msg.role === 'assistant' && msg.entities && (
                    <EntityPills entities={msg.entities} />
                  )}

                  {msg.role === 'assistant' &&
                    msg.citations &&
                    msg.citations.length > 0 && (
                      <div className="mt-4 space-y-2 border-t border-border pt-3">
                        <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                          Evidence Citations ({msg.citations.length})
                        </p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {msg.citations.slice(0, 6).map((c) => (
                            <div
                              key={c.event_id}
                              className="rounded-lg border border-border bg-card p-2.5 text-[11px]"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
                                  {c.event_id}
                                </span>
                                <span className="font-mono text-[10px] text-muted-foreground">
                                  {c.severity}
                                </span>
                              </div>
                              <p className="mt-1 truncate text-foreground">
                                {c.actor} → {c.action}
                              </p>
                              <p className="font-mono text-[10px] text-muted-foreground">
                                {formatUtc(c.timestamp)}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                </div>
              </div>
            ))}

            {asking && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin text-sky-500" aria-hidden="true" />
                <span>Retrieving graph context & vector matches…</span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitQuestion();
            }}
            className="flex items-center gap-2 border-t border-border p-3"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about events, files, users, IPs, or what happened before/after…"
              className="flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              disabled={asking || input.trim().length < 2}
              aria-label="Send question"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-sky-600 px-4 text-xs font-semibold text-white transition-colors hover:bg-sky-500 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              Ask
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
