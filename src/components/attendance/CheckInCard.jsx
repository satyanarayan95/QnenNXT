"use client";
import { useState, useEffect, useRef, lazy, Suspense } from "react";
import { Play, Square, Coffee, Clock, X, Send, FileText, CheckCircle2, AlertTriangle, Sparkles, Timer, Sun, Moon, Sunset } from "lucide-react";
import { format } from "date-fns";
import { useSession } from "next-auth/react";
import { logActivity, ACTION_TYPES } from "@/lib/activityLogger";

const MiniRTE = lazy(() => import("@/components/shared/MiniRTE"));

/* ── Helpers ───────────────────────────────────────────── */
const fmtTime = (secs) => ({
  h: String(Math.floor(secs / 3600)).padStart(2, "0"),
  m: String(Math.floor((secs % 3600) / 60)).padStart(2, "0"),
  s: String(secs % 60).padStart(2, "0"),
});

const dayPeriodIcon = () => {
  const h = new Date().getHours();
  if (h < 12) return <Sun size={14} className="text-amber-400" />;
  if (h < 17) return <Sunset size={14} className="text-orange-400" />;
  return <Moon size={14} className="text-indigo-300" />;
};

/* ── STATUS CONFIG ─────────────────────────────────────── */
const STATUS = {
  idle:  { label: "Ready", color: "text-slate-400", bg: "bg-slate-500/10", border: "border-slate-500/20", accent: "#64748b" },
  in:    { label: "Working", color: "text-emerald-400", bg: "bg-emerald-500/10", border: "border-emerald-500/25", accent: "#10b981" },
  break: { label: "On Break", color: "text-amber-400", bg: "bg-amber-500/10", border: "border-amber-500/25", accent: "#f59e0b" },
  out:   { label: "Day Complete", color: "text-violet-400", bg: "bg-violet-500/10", border: "border-violet-500/20", accent: "#8b5cf6" },
};

/* ── Component ─────────────────────────────────────────── */
export default function CheckInCard() {
  const { data: session } = useSession();
  const today = format(new Date(), "yyyy-MM-dd");

  /* state */
  const [mounted, setMounted] = useState(false);
  const [status, setStatus] = useState("idle");
  const [punchInTime, setPunchInTime] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [sessions, setSessions] = useState([]);

  // objectives / summary
  const [objectives, setObjectives] = useState("");
  const [summary, setSummary] = useState("");
  const [savedObjectives, setSavedObjectives] = useState("");
  const [savedSummary, setSavedSummary] = useState("");

  // modal
  const [modal, setModal] = useState(null); // "punchIn" | "punchOut" | null
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // clock
  const [now, setNow] = useState(new Date());
  const timerRef = useRef(null);
  const clockRef = useRef(null);

  const ui = {
    email: session?.user?.email || "",
    name: session?.user?.name || "",
    role: session?.user?.role || "bde",
  };

  /* ── Load attendance ────────────────────────────────── */
  useEffect(() => {
    setMounted(true);
    (async () => {
      try {
        const r = await fetch(`/api/attendance?date=${today}`);
        if (!r.ok) return;
        const d = await r.json();
        setStatus(d.status || "idle");
        setSessions(d.sessions || []);
        setSavedObjectives(d.punch_in_objectives || "");
        setSavedSummary(d.punch_out_summary || "");
        if (d.punch_in_time) {
          const pin = new Date(d.punch_in_time).getTime();
          setPunchInTime(pin);
          setElapsed(d.elapsed_seconds ?? Math.max(0, Math.floor((Date.now() - pin) / 1000)));
        }
      } catch {}
    })();
  }, [today]);

  /* timers */
  useEffect(() => {
    if (status === "in") timerRef.current = setInterval(() => setElapsed(s => s + 1), 1000);
    else clearInterval(timerRef.current);
    return () => clearInterval(timerRef.current);
  }, [status]);

  useEffect(() => {
    clockRef.current = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(clockRef.current);
  }, []);

  /* ── API persist ────────────────────────────────────── */
  const persist = async (st, s, pin, extras = {}) => {
    setSaving(true); setError("");
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date: today, status: st, sessions: s, punchInTime: pin ? new Date(pin).toISOString() : null, elapsedSeconds: elapsed, ...extras }),
      });
      if (!res.ok) throw new Error((await res.json()).error || "Failed");
      return true;
    } catch (e) { setError(e.message); return false; }
    finally { setSaving(false); }
  };

  /* ── Actions ────────────────────────────────────────── */
  const doPunchIn = async () => {
    if (!objectives.replace(/<[^>]*>/g, "").trim()) { setError("Write at least one objective before starting"); return; }
    const t = Date.now();
    const newS = [...sessions, { type: "work", start: t, end: null }];
    if (await persist("in", newS, t, { punchInObjectives: objectives })) {
      setPunchInTime(t); setStatus("in"); setSessions(newS); setSavedObjectives(objectives); setModal(null);
      logActivity({ ...ui, userEmail: ui.email, userName: ui.name, action: ACTION_TYPES.ATTENDANCE_IN });
    }
  };

  const doPunchOut = async () => {
    if (!summary.replace(/<[^>]*>/g, "").trim()) { setError("Write what you accomplished before ending the day"); return; }
    const t = Date.now();
    const newS = sessions.map((s, i) => i === sessions.length - 1 ? { ...s, end: t } : s);
    if (await persist("out", newS, null, { punchOutSummary: summary })) {
      setSessions(newS); setStatus("out"); setSavedSummary(summary); setModal(null);
      logActivity({ ...ui, userEmail: ui.email, userName: ui.name, action: ACTION_TYPES.ATTENDANCE_OUT, details: { elapsedSeconds: elapsed } });
    }
  };

  const doBreak = async () => {
    const next = status === "in" ? "break" : "in";
    if (await persist(next, sessions, punchInTime)) {
      setStatus(next);
      logActivity({ ...ui, userEmail: ui.email, userName: ui.name, action: ACTION_TYPES.ATTENDANCE_BREAK, details: { type: next === "break" ? "start" : "end" } });
    }
  };

  /* ── Derived ────────────────────────────────────────── */
  const sc = STATUS[status];
  const t = fmtTime(elapsed);

  /* ── Render ─────────────────────────────────────────── */
  return (
    <>
      <div className="glass rounded-2xl overflow-hidden relative">
        {/* Colored accent bar at top */}
        <div className="h-1 w-full" style={{ background: `linear-gradient(90deg, ${sc.accent}, transparent)` }} />

        <div className="p-6 space-y-5">
          {/* Row: date + badge */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-slate-400">
              {dayPeriodIcon()}
              {mounted ? format(now, "EEEE, MMM d") : "Loading..."}
            </div>
            <span className={`text-[10px] font-bold px-2.5 py-1 rounded-full uppercase tracking-widest border ${sc.bg} ${sc.border} ${sc.color}`}>
              {sc.label}
            </span>
          </div>

          {/* Clock */}
          <div className="text-center">
            {mounted ? (
              <>
                <p className="text-5xl font-mono font-black tracking-tight text-white tabular-nums leading-none">
                  {format(now, "hh:mm")}
                  <span className="text-2xl text-slate-500 font-bold ml-1">{format(now, "ss")}</span>
                  <span className="text-sm text-slate-500 ml-1.5 font-semibold">{format(now, "a")}</span>
                </p>
              </>
            ) : (
              <div className="h-12 w-52 mx-auto rounded-lg bg-white/5 animate-pulse" />
            )}
          </div>

          {/* Timer strip */}
          {(status === "in" || status === "break" || status === "out") && (
            <div className={`rounded-xl p-3 flex items-center justify-between border ${
              status === "in" ? "bg-emerald-950/30 border-emerald-500/15" :
              status === "break" ? "bg-amber-950/30 border-amber-500/15" :
              "bg-white/5 border-white/10"
            }`}>
              <div className="flex items-center gap-2">
                <Timer size={13} className={sc.color} />
                <span className="text-[11px] text-slate-500 uppercase tracking-wider font-medium">Time on Desk</span>
              </div>
              <div className="flex items-baseline gap-0.5 font-mono">
                <span className={`text-xl font-bold tabular-nums ${status === "in" ? "text-emerald-400" : "text-slate-300"}`}>{t.h}</span>
                <span className="text-slate-600 text-sm">h</span>
                <span className={`text-xl font-bold tabular-nums ${status === "in" ? "text-emerald-400" : "text-slate-300"} ml-1`}>{t.m}</span>
                <span className="text-slate-600 text-sm">m</span>
                <span className={`text-xl font-bold tabular-nums ${status === "in" ? "text-emerald-400" : "text-slate-300"} ml-1`}>{t.s}</span>
                <span className="text-slate-600 text-sm">s</span>
              </div>
            </div>
          )}

          {/* Punch-in time label */}
          {punchInTime && mounted && status !== "idle" && (
            <p className="text-center text-[11px] text-slate-600">
              Punched in at <span className="text-slate-400 font-medium">{format(new Date(punchInTime), "hh:mm a")}</span>
            </p>
          )}

          {/* ── ACTION BUTTONS ────────────────────────── */}
          <div className="space-y-2.5">
            {status === "idle" && (
              <button
                onClick={() => { setError(""); setObjectives(""); setModal("punchIn"); }}
                className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-xl font-semibold text-sm text-white
                  bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500
                  shadow-lg shadow-emerald-500/20 transition-all active:scale-[0.98]"
              >
                <Play size={15} fill="white" /> Start Your Day
              </button>
            )}

            {(status === "in" || status === "break") && (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  onClick={doBreak}
                  className={`flex items-center justify-center gap-2 py-3 rounded-xl font-medium text-sm transition-all active:scale-[0.98] ${
                    status === "break"
                      ? "bg-amber-500 text-white shadow-lg shadow-amber-500/20 hover:bg-amber-400"
                      : "bg-white/5 text-slate-300 border border-white/10 hover:bg-amber-500/10 hover:border-amber-500/30 hover:text-amber-300"
                  }`}
                >
                  <Coffee size={14} />
                  {status === "break" ? "Resume" : "Break"}
                </button>
                <button
                  onClick={() => { setError(""); setSummary(""); setModal("punchOut"); }}
                  className="flex items-center justify-center gap-2 py-3 rounded-xl font-medium text-sm
                    bg-red-500/10 text-red-300 border border-red-500/25 hover:bg-red-500/20 hover:border-red-500/40
                    transition-all active:scale-[0.98]"
                >
                  <Square size={13} fill="currentColor" /> End Day
                </button>
              </div>
            )}

            {status === "out" && (
              <div className="rounded-xl bg-violet-500/5 border border-violet-500/15 p-4 space-y-3 text-center">
                <div className="flex items-center justify-center gap-2 text-violet-400">
                  <CheckCircle2 size={16} />
                  <span className="text-sm font-semibold">Day Complete — Great work!</span>
                </div>

                {/* Side-by-side summary */}
                <div className="grid grid-cols-1 gap-2 text-left">
                  {savedObjectives && (
                    <div className="bg-white/5 rounded-lg p-3 border border-white/5">
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1"><FileText size={9} /> Planned</p>
                      <div className="text-xs text-slate-400 leading-relaxed [&_ul]:list-disc [&_ul]:pl-3.5 [&_ol]:list-decimal [&_ol]:pl-3.5 [&_p]:my-0.5" dangerouslySetInnerHTML={{ __html: savedObjectives }} />
                    </div>
                  )}
                  {savedSummary && (
                    <div className="bg-emerald-500/5 rounded-lg p-3 border border-emerald-500/10">
                      <p className="text-[10px] text-emerald-500/80 uppercase tracking-wider mb-1.5 flex items-center gap-1"><CheckCircle2 size={9} /> Accomplished</p>
                      <div className="text-xs text-slate-400 leading-relaxed [&_ul]:list-disc [&_ul]:pl-3.5 [&_ol]:list-decimal [&_ol]:pl-3.5 [&_p]:my-0.5" dangerouslySetInnerHTML={{ __html: savedSummary }} />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── PUNCH-IN MODAL ────────────────────────────── */}
      {modal === "punchIn" && (
        <ModalSheet onClose={() => setModal(null)} title="Start Your Day" subtitle="Write your objectives for today" accent="emerald">
          <div className="space-y-4">
            <div className="bg-amber-500/5 border border-amber-500/15 rounded-lg px-3.5 py-2.5 flex items-start gap-2.5">
              <AlertTriangle size={13} className="text-amber-400 mt-0.5 flex-shrink-0" />
              <p className="text-[11px] text-amber-300/90 leading-relaxed">You must outline today's objectives before punching in. This helps track daily focus and productivity.</p>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 mb-2 block">Today's Objectives <span className="text-red-400">*</span></label>
              <Suspense fallback={<div className="h-32 bg-white/5 rounded-xl animate-pulse" />}>
                <MiniRTE content={objectives} onChange={setObjectives} placeholder="• What will you work on today?\n• Key tasks, meetings, follow-ups..." minHeight="120px" />
              </Suspense>
            </div>

            {error && <ErrorBanner msg={error} />}

            {/* ── ACTION BUTTONS ROW ── */}
            <div className="flex items-center justify-between pt-2 border-t border-white/5">
              <button onClick={() => setModal(null)} className="px-4 py-2 text-sm text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-all font-medium">
                Cancel
              </button>
              <button onClick={doPunchIn} disabled={saving}
                className="flex items-center gap-2 px-6 py-2.5 text-sm font-semibold rounded-xl text-white
                  bg-gradient-to-r from-emerald-500 to-emerald-600 hover:from-emerald-400 hover:to-emerald-500
                  shadow-lg shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {saving ? <Spinner /> : <Play size={13} fill="white" />}
                Start Day
              </button>
            </div>
          </div>
        </ModalSheet>
      )}

      {/* ── PUNCH-OUT MODAL ───────────────────────────── */}
      {modal === "punchOut" && (
        <ModalSheet onClose={() => setModal(null)} title="End Your Day" subtitle="What did you accomplish?" accent="red">
          <div className="space-y-4">
            {savedObjectives && (
              <div className="bg-white/5 rounded-lg p-3 border border-white/5">
                <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1"><FileText size={9} /> Today's planned objectives</p>
                <div className="text-xs text-slate-400 leading-relaxed [&_ul]:list-disc [&_ul]:pl-3.5 [&_ol]:list-decimal [&_ol]:pl-3.5 [&_p]:my-0.5" dangerouslySetInnerHTML={{ __html: savedObjectives }} />
              </div>
            )}

            <div className="bg-amber-500/5 border border-amber-500/15 rounded-lg px-3.5 py-2.5 flex items-start gap-2.5">
              <AlertTriangle size={13} className="text-amber-400 mt-0.5 flex-shrink-0" />
              <p className="text-[11px] text-amber-300/90 leading-relaxed">Please summarize what you accomplished today before punching out.</p>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-300 mb-2 block">Accomplishment Summary <span className="text-red-400">*</span></label>
              <Suspense fallback={<div className="h-32 bg-white/5 rounded-xl animate-pulse" />}>
                <MiniRTE content={summary} onChange={setSummary} placeholder="• Tasks completed, progress made\n• Blockers encountered\n• Carry-forward items" minHeight="120px" />
              </Suspense>
            </div>

            {error && <ErrorBanner msg={error} />}

            <div className="flex items-center justify-between pt-2 border-t border-white/5">
              <button onClick={() => setModal(null)} className="px-4 py-2 text-sm text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-all font-medium">
                Cancel
              </button>
              <button onClick={doPunchOut} disabled={saving}
                className="flex items-center gap-2 px-6 py-2.5 text-sm font-semibold rounded-xl text-white
                  bg-gradient-to-r from-red-500 to-red-600 hover:from-red-400 hover:to-red-500
                  shadow-lg shadow-red-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              >
                {saving ? <Spinner /> : <Square size={12} fill="white" />}
                End Day
              </button>
            </div>
          </div>
        </ModalSheet>
      )}
    </>
  );
}

/* ── Reusable sub-components ───────────────────────────── */
function ModalSheet({ onClose, title, subtitle, accent, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm modal-backdrop" />
      <div className="relative w-full max-w-lg bg-surface-800 rounded-2xl shadow-2xl overflow-hidden modal-content border border-white/10" onClick={e => e.stopPropagation()}>
        <div className="h-1 w-full" style={{ background: accent === "emerald" ? "linear-gradient(90deg, #10b981, #059669)" : "linear-gradient(90deg, #ef4444, #dc2626)" }} />
        <div className="px-6 pt-5 pb-2">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-white">{title}</h3>
              {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
            </div>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-slate-500 hover:text-white transition-colors"><X size={16} /></button>
          </div>
        </div>
        <div className="px-6 pb-6">{children}</div>
      </div>
    </div>
  );
}

function Spinner() {
  return <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />;
}

function ErrorBanner({ msg }) {
  return (
    <div className="flex items-center gap-2 px-3.5 py-2.5 bg-red-500/10 border border-red-500/20 rounded-lg">
      <AlertTriangle size={12} className="text-red-400 flex-shrink-0" />
      <p className="text-xs text-red-300">{msg}</p>
    </div>
  );
}
