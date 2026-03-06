"use client";
import { useState, useEffect, lazy, Suspense } from "react";
import { format, startOfWeek, addDays, isSameDay, subWeeks } from "date-fns";
import { CheckCircle2, Circle, Target, ChevronDown, ChevronUp, Lock, AlertTriangle, Send, ClipboardList, ArrowRight, X, Pencil, Save, Undo2 } from "lucide-react";
import { useSession } from "next-auth/react";
import { logActivity, ACTION_TYPES } from "@/lib/activityLogger";

const MiniRTE = lazy(() => import("@/components/shared/MiniRTE"));

export default function WeeklyGoals() {
  const { data: session } = useSession();
  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const days = Array.from({ length: 5 }, (_, i) => addDays(weekStart, i));
  const weekStartStr = format(weekStart, "yyyy-MM-dd");
  const prevWeekStartStr = format(startOfWeek(subWeeks(today, 1), { weekStartsOn: 1 }), "yyyy-MM-dd");

  /* ── State ───────────────────────────────────────────── */
  // Current week
  const [weekGoal, setWeekGoal] = useState("");
  const [dayGoals, setDayGoals] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const [mounted, setMounted] = useState(false);

  // Last week review
  const [reviewText, setReviewText] = useState("");
  const [prevWeekGoal, setPrevWeekGoal] = useState("");
  const [needsReview, setNeedsReview] = useState(false);
  const [showReviewStep, setShowReviewStep] = useState(false);

  // Editing states
  const [editMode, setEditMode] = useState(false); // editing current week goal
  const [draftGoal, setDraftGoal] = useState("");

  // UI
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [confirmSubmitGoals, setConfirmSubmitGoals] = useState(false);
  const [confirmSubmitReview, setConfirmSubmitReview] = useState(false);

  const ui = { userEmail: session?.user?.email || "", userName: session?.user?.name || "", role: session?.user?.role || "bde" };

  /* ── Fetch ───────────────────────────────────────────── */
  useEffect(() => {
    setMounted(true);
    (async () => {
      try {
        const [curRes, prevRes] = await Promise.all([
          fetch(`/api/weekly-goals?weekStart=${weekStartStr}`),
          fetch(`/api/weekly-goals?weekStart=${prevWeekStartStr}`),
        ]);

        if (curRes.ok) {
          const d = await curRes.json();
          setWeekGoal(d.week_goal || d.weekGoal || "");
          setDayGoals(d.day_goals || d.dayGoals || {});
          setSubmitted(d.submitted || false);
          setReviewText(d.last_week_review || "");
        }

        if (prevRes.ok) {
          const pd = await prevRes.json();
          const pg = pd.week_goal || pd.weekGoal || "";
          setPrevWeekGoal(pg);
          const hasReview = (pd.last_week_review || "").replace(/<[^>]*>/g, "").trim().length > 0;
          if (pg.replace(/<[^>]*>/g, "").trim() && !hasReview) {
            setNeedsReview(true);
            setShowReviewStep(true);
          }
        }
      } catch {}
    })();
  }, [weekStartStr, prevWeekStartStr]);

  /* ── Persist helper ──────────────────────────────────── */
  const persistCurrent = async (updates) => {
    setSaving(true); setError("");
    try {
      const r = await fetch("/api/weekly-goals", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekStart: weekStartStr, ...updates }),
      });
      if (!r.ok) throw new Error((await r.json()).error);
      return true;
    } catch (e) { setError(e.message); return false; }
    finally { setSaving(false); }
  };

  /* ── Handlers ────────────────────────────────────────── */
  const handleSaveReview = async () => {
    const plain = reviewText.replace(/<[^>]*>/g, "").trim();
    if (!plain) { setError("Write what you accomplished last week"); return; }
    setSaving(true); setError("");
    try {
      const r = await fetch("/api/weekly-goals", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekStart: prevWeekStartStr, lastWeekReview: reviewText, forceReviewOnly: true }),
      });
      if (!r.ok) throw new Error((await r.json()).error);
      setNeedsReview(false); setShowReviewStep(false); setConfirmSubmitReview(false);
      logActivity({ ...ui, action: ACTION_TYPES.WEEKLY_REVIEW_SUBMIT });
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  };

  const handleSaveDraft = async () => {
    const ok = await persistCurrent({ weekGoal: draftGoal, dayGoals });
    if (ok) { setWeekGoal(draftGoal); setEditMode(false); }
  };

  const handleCancelEdit = () => {
    setEditMode(false); setDraftGoal(""); setError("");
  };

  const handleSubmitGoals = async () => {
    const goal = draftGoal || weekGoal;
    if (!goal.replace(/<[^>]*>/g, "").trim()) { setError("Write your goals before submitting"); return; }
    const ok = await persistCurrent({ weekGoal: goal, dayGoals, submitted: true });
    if (ok) { setWeekGoal(goal); setSubmitted(true); setEditMode(false); setConfirmSubmitGoals(false);
      logActivity({ ...ui, action: ACTION_TYPES.WEEKLY_GOAL_SUBMIT });
    }
  };

  const toggleDay = async (dateStr) => {
    if (submitted) return;
    const upd = { ...dayGoals, [dateStr]: !dayGoals[dateStr] };
    setDayGoals(upd);
    await persistCurrent({ weekGoal, dayGoals: upd });
  };

  const completedDays = days.filter(d => dayGoals[format(d, "yyyy-MM-dd")]).length;
  const hasGoal = weekGoal && weekGoal.replace(/<[^>]*>/g, "").trim().length > 0;

  /* ── Render ─────────────────────────────────────────── */
  return (
    <div className="glass rounded-2xl overflow-hidden">
      <div className="h-1 w-full bg-gradient-to-r from-violet-500 to-fuchsia-500" />

      <div className="p-6 space-y-4">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target size={15} className="text-violet-400" />
            <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Weekly Goals</h2>
            <span className="text-[11px] text-slate-600 font-medium ml-1">
              {format(weekStart, "MMM d")} — {format(addDays(weekStart, 4), "MMM d")}
            </span>
            {submitted && (
              <span className="flex items-center gap-1 text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20 ml-1">
                <Lock size={9} /> Submitted
              </span>
            )}
          </div>
          <button onClick={() => setExpanded(!expanded)} className="p-1.5 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-all">
            {expanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        </div>

        {expanded && (
          <>
            {/* Error */}
            {error && (
              <div className="flex items-center gap-2 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-lg">
                <AlertTriangle size={12} className="text-red-400 flex-shrink-0" />
                <p className="text-xs text-red-300 flex-1">{error}</p>
                <button onClick={() => setError("")} className="text-red-400 hover:text-red-300"><X size={12} /></button>
              </div>
            )}

            {/* ════════════ STEP 1: REVIEW LAST WEEK ════════════ */}
            {showReviewStep && needsReview && (
              <div className="border border-amber-500/20 bg-amber-500/[0.03] rounded-xl p-5 space-y-4 animate-fade-in">
                <div className="flex items-center gap-2">
                  <ClipboardList size={14} className="text-amber-400" />
                  <h3 className="text-sm font-bold text-amber-300">Step 1: Review Last Week</h3>
                </div>
                <p className="text-[11px] text-amber-400/60 leading-relaxed">
                  Before setting this week's goals, reflect on what you accomplished last week. This review helps track growth and identify areas for improvement.
                </p>

                {/* prev week goals reference */}
                {prevWeekGoal && prevWeekGoal !== "<p></p>" && (
                  <div className="bg-white/5 rounded-lg p-3 border border-white/5">
                    <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1.5 flex items-center gap-1"><Target size={9} /> Last week's goals</p>
                    <div className="text-xs text-slate-300 leading-relaxed [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_p]:my-0.5 [&_strong]:font-semibold [&_strong]:text-white"
                      dangerouslySetInnerHTML={{ __html: prevWeekGoal }} />
                  </div>
                )}

                <div>
                  <label className="text-xs font-medium text-slate-300 mb-2 block">What did you accomplish? <span className="text-red-400">*</span></label>
                  <Suspense fallback={<div className="h-24 bg-white/5 rounded-xl animate-pulse" />}>
                    <MiniRTE content={reviewText} onChange={setReviewText} placeholder="Reflect on last week: tasks done, blockers faced, learnings..." minHeight="80px" />
                  </Suspense>
                </div>

                {/* ── ACTION BUTTONS FOR REVIEW ── */}
                {confirmSubmitReview ? (
                  <div className="space-y-3">
                    <div className="flex items-start gap-2 px-3 py-2 bg-amber-500/10 border border-amber-500/20 rounded-lg">
                      <AlertTriangle size={12} className="text-amber-400 flex-shrink-0 mt-0.5" />
                      <p className="text-[11px] text-amber-300/80">Once submitted, your review cannot be modified.</p>
                    </div>
                    <div className="flex items-center justify-end gap-2">
                      <button onClick={() => setConfirmSubmitReview(false)} className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-all">
                        <Undo2 size={11} /> Cancel
                      </button>
                      <button onClick={handleSaveReview} disabled={saving}
                        className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-white rounded-lg transition-all disabled:opacity-50 shadow-md shadow-amber-500/20"
                      >
                        {saving ? <div className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <Send size={11} />}
                        Confirm & Submit Review
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-end gap-2 pt-1 border-t border-white/5">
                    <button onClick={() => setConfirmSubmitReview(true)}
                      className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg hover:bg-amber-500/30 transition-all"
                    >
                      <ArrowRight size={12} /> Submit Review & Continue
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Lock banner */}
            {submitted && (
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 bg-amber-500/5 border border-amber-500/15 rounded-lg">
                <Lock size={11} className="text-amber-400 flex-shrink-0" />
                <p className="text-[11px] text-amber-300/80">Weekly goals have been submitted and are locked. They cannot be modified.</p>
              </div>
            )}

            {/* ════════════ STEP 2: THIS WEEK'S GOALS ════════════ */}
            {(!needsReview || !showReviewStep) && (
              <>
                {/* Goal editor / display */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-medium text-slate-400">This week I want to...</label>
                    {/* Edit button when has content but not editing and not submitted */}
                    {hasGoal && !editMode && !submitted && (
                      <button onClick={() => { setDraftGoal(weekGoal); setEditMode(true); setError(""); }}
                        className="flex items-center gap-1 text-[11px] text-indigo-400 hover:text-indigo-300 transition-colors font-medium"
                      >
                        <Pencil size={11} /> Edit
                      </button>
                    )}
                  </div>

                  {submitted ? (
                    /* Read-only submitted view */
                    hasGoal ? (
                      <div className="bg-white/5 rounded-xl p-4 border border-white/5">
                        <div className="text-sm text-slate-300 leading-relaxed [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_p]:my-0.5 [&_a]:text-indigo-400 [&_strong]:font-semibold [&_strong]:text-white"
                          dangerouslySetInnerHTML={{ __html: weekGoal }} />
                      </div>
                    ) : <p className="text-xs text-slate-600 italic">No goals were set</p>
                  ) : editMode ? (
                    /* Edit mode */
                    <div className="space-y-3 bg-white/[0.03] rounded-xl p-4 border border-white/10">
                      <Suspense fallback={<div className="h-24 bg-white/5 rounded-xl animate-pulse" />}>
                        <MiniRTE content={draftGoal} onChange={setDraftGoal} placeholder="• Close 3 deals\n• Follow up with 10 leads\n• Prepare pitch deck…" minHeight="80px" />
                      </Suspense>
                      {/* ── EXPLICIT SAVE / CANCEL BUTTONS ── */}
                      <div className="flex items-center justify-end gap-2 pt-1 border-t border-white/5">
                        <button onClick={handleCancelEdit} className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-all border border-transparent hover:border-white/10">
                          <Undo2 size={11} /> Cancel
                        </button>
                        <button onClick={handleSaveDraft} disabled={saving}
                          className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-violet-500 hover:bg-violet-400 rounded-lg transition-all disabled:opacity-50 shadow-md shadow-violet-500/20"
                        >
                          {saving ? <div className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <Save size={12} />}
                          Save Draft
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Empty state / click to write */
                    hasGoal ? (
                      <div onClick={() => { setDraftGoal(weekGoal); setEditMode(true); setError(""); }}
                        className="bg-white/5 rounded-xl p-4 border border-white/5 cursor-pointer hover:bg-white/[0.07] hover:border-indigo-500/20 transition-all group"
                      >
                        <div className="text-sm text-slate-300 leading-relaxed [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_p]:my-0.5 [&_strong]:font-semibold [&_strong]:text-white"
                          dangerouslySetInnerHTML={{ __html: weekGoal }} />
                        <p className="text-[10px] text-slate-600 mt-2 group-hover:text-slate-400 transition-colors flex items-center gap-1"><Pencil size={9} /> Click to edit</p>
                      </div>
                    ) : (
                      <button onClick={() => { setDraftGoal(""); setEditMode(true); setError(""); }}
                        className="w-full flex items-center gap-2 px-4 py-3 bg-white/[0.03] border border-dashed border-white/15 rounded-xl text-sm text-slate-500 hover:text-slate-200 hover:bg-white/[0.06] hover:border-violet-500/40 transition-all group"
                      >
                        <Target size={14} className="text-violet-400 group-hover:text-violet-300" /> Set this week's goals...
                      </button>
                    )
                  )}
                </div>

                {/* Day strip */}
                {mounted && (
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs font-medium text-slate-500">Daily Completion</label>
                      <span className="text-xs font-bold text-violet-400">{completedDays}/5</span>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {days.map(day => {
                        const ds = format(day, "yyyy-MM-dd");
                        const td = isSameDay(day, today);
                        const dn = dayGoals[ds];
                        const past = day < today && !td;
                        return (
                          <button key={ds} onClick={() => toggleDay(ds)} disabled={submitted}
                            className={`flex flex-col items-center gap-1 py-2.5 px-1 rounded-xl border transition-all ${submitted ? "cursor-default" : "cursor-pointer active:scale-95"} ${
                              dn ? "bg-violet-500/15 border-violet-500/30 text-violet-300" :
                              td ? "border-indigo-500/40 bg-indigo-500/10 text-slate-300" :
                              past ? "border-white/5 bg-white/[0.02] text-slate-700" :
                              "border-white/10 bg-white/5 text-slate-500"
                            }`}
                          >
                            <span className="text-[10px] font-semibold uppercase">{format(day, "EEE")}</span>
                            {dn ? <CheckCircle2 size={16} className="text-violet-400" /> : <Circle size={16} />}
                            <span className="text-[10px] font-medium">{format(day, "d")}</span>
                          </button>
                        );
                      })}
                    </div>
                    {/* Progress */}
                    <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden mt-3">
                      <div className="h-full rounded-full bg-violet-500 transition-all duration-700" style={{ width: `${(completedDays / 5) * 100}%` }} />
                    </div>
                  </div>
                )}

                {/* Submit Goals button */}
                {mounted && !submitted && hasGoal && (
                  <div className="border-t border-white/10 pt-3">
                    {confirmSubmitGoals ? (
                      <div className="space-y-3">
                        <div className="flex items-start gap-2.5 px-3.5 py-2.5 bg-amber-500/5 border border-amber-500/15 rounded-lg">
                          <AlertTriangle size={13} className="text-amber-400 flex-shrink-0 mt-0.5" />
                          <div>
                            <p className="text-xs text-amber-300 font-semibold">Confirm Submission</p>
                            <p className="text-[11px] text-amber-400/60 mt-0.5">Once submitted, weekly goals cannot be changed. This is permanent.</p>
                          </div>
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <button onClick={() => setConfirmSubmitGoals(false)} className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-all">
                            <Undo2 size={11} /> Cancel
                          </button>
                          <button onClick={handleSubmitGoals} disabled={saving}
                            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-violet-500 hover:bg-violet-400 text-white rounded-lg transition-all disabled:opacity-50 shadow-md shadow-violet-500/20"
                          >
                            {saving ? <div className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <Send size={11} />}
                            Yes, Submit Goals
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button onClick={() => setConfirmSubmitGoals(true)}
                        className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-violet-300 bg-violet-500/10 border border-violet-500/20 rounded-xl hover:bg-violet-500/20 hover:border-violet-500/30 transition-all"
                      >
                        <Send size={12} /> Submit Weekly Goals
                      </button>
                    )}
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
