"use client";
import { useState, useEffect, lazy, Suspense } from "react";
import { Plus, Trash2, CheckCircle2, Circle, Lock, AlertTriangle, Send, X, FileText, Pencil, Save, Undo2 } from "lucide-react";
import { format } from "date-fns";
import { useSession } from "next-auth/react";
import { logActivity, ACTION_TYPES } from "@/lib/activityLogger";

const MiniRTE = lazy(() => import("@/components/shared/MiniRTE"));

export default function ObjectivesPanel() {
  const { data: session } = useSession();
  const today = format(new Date(), "yyyy-MM-dd");

  const [tasks, setTasks] = useState([]);
  const [showEditor, setShowEditor] = useState(false);
  const [editorContent, setEditorContent] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [mounted, setMounted] = useState(false);
  const [allSubmitted, setAllSubmitted] = useState(false);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const ui = { userEmail: session?.user?.email || "", userName: session?.user?.name || "", role: session?.user?.role || "bde" };

  useEffect(() => {
    setMounted(true);
    (async () => {
      try {
        const r = await fetch(`/api/objectives?date=${today}`);
        if (r.ok) {
          const d = await r.json();
          setTasks(d);
          if (d.length > 0 && d.every(t => t.submitted)) setAllSubmitted(true);
        }
      } catch {}
    })();
  }, [today]);

  /* ── CRUD actions ───────────────────────────────────── */
  const handleSave = async () => {
    const plain = editorContent.replace(/<[^>]*>/g, "").trim();
    if (!plain) { setError("Objective cannot be empty"); return; }
    setError(""); setSaving(true);
    try {
      if (editingId) {
        const r = await fetch("/api/objectives", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: editingId, html: editorContent }) });
        if (!r.ok) throw new Error((await r.json()).error);
        const u = await r.json();
        setTasks(tasks.map(t => t.id === editingId ? u : t));
      } else {
        const r = await fetch("/api/objectives", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ html: editorContent, date: today }) });
        if (!r.ok) throw new Error((await r.json()).error);
        const n = await r.json();
        setTasks([...tasks, n]);
        logActivity({ ...ui, action: ACTION_TYPES.OBJECTIVE_ADD, details: { date: today } });
      }
      setEditorContent(""); setEditingId(null); setShowEditor(false);
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  };

  const handleEdit = (task) => {
    if (task.submitted || allSubmitted) return;
    setEditingId(task.id); setEditorContent(task.html); setShowEditor(true); setError("");
  };

  const handleCancel = () => {
    setEditingId(null); setEditorContent(""); setShowEditor(false); setError("");
  };

  const handleToggle = async (id) => {
    const task = tasks.find(t => t.id === id);
    if (!task || task.submitted || allSubmitted) return;
    try {
      const r = await fetch("/api/objectives", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, done: !task.done }) });
      if (r.ok) {
        const u = await r.json(); setTasks(tasks.map(t => t.id === id ? u : t));
        if (!task.done) logActivity({ ...ui, action: ACTION_TYPES.OBJECTIVE_COMPLETE, details: { date: today } });
      }
    } catch {}
  };

  const handleDelete = async (id) => {
    const task = tasks.find(t => t.id === id);
    if (task?.submitted || allSubmitted) return;
    try {
      const r = await fetch(`/api/objectives?id=${id}`, { method: "DELETE" });
      if (r.ok) setTasks(tasks.filter(t => t.id !== id));
      else { const d = await r.json(); setError(d.error); }
    } catch {}
  };

  const handleSubmitAll = async () => {
    setSubmitting(true); setError("");
    try {
      const r = await fetch("/api/objectives", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: today }) });
      if (r.ok) {
        const u = await r.json(); setTasks(u); setAllSubmitted(true); setConfirmSubmit(false);
        logActivity({ ...ui, action: ACTION_TYPES.OBJECTIVE_SUBMIT, details: { date: today, count: tasks.length } });
      } else throw new Error((await r.json()).error);
    } catch (e) { setError(e.message); }
    finally { setSubmitting(false); }
  };

  const done = tasks.filter(t => t.done).length;
  const pct = tasks.length ? Math.round((done / tasks.length) * 100) : 0;

  /* ── Render ─────────────────────────────────────────── */
  return (
    <div className="glass rounded-2xl overflow-hidden h-full flex flex-col">
      {/* Accent bar */}
      <div className="h-1 w-full bg-gradient-to-r from-indigo-500 to-violet-500" />

      <div className="p-6 flex flex-col gap-4 flex-1">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText size={14} className="text-indigo-400" />
            <h2 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Daily Objectives</h2>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-500">{done}/{tasks.length}</span>
            {allSubmitted && (
              <span className="flex items-center gap-1 text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                <Lock size={9} /> Submitted
              </span>
            )}
          </div>
        </div>

        {/* Lock banner */}
        {allSubmitted && (
          <div className="flex items-center gap-2.5 px-3.5 py-2.5 bg-amber-500/5 border border-amber-500/15 rounded-lg">
            <Lock size={11} className="text-amber-400 flex-shrink-0" />
            <p className="text-[11px] text-amber-300/80">These objectives have been submitted and are now locked. They cannot be modified or deleted.</p>
          </div>
        )}

        {/* Progress bar */}
        {tasks.length > 0 && (
          <div>
            <div className="flex items-center justify-between text-[11px] mb-1.5">
              <span className="text-slate-500">Progress</span>
              <span className={`font-bold ${pct >= 80 ? "text-emerald-400" : pct >= 50 ? "text-amber-400" : "text-indigo-400"}`}>{pct}%</span>
            </div>
            <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
              <div className={`h-full rounded-full transition-all duration-700 ${pct >= 80 ? "bg-emerald-500" : pct >= 50 ? "bg-amber-500" : "bg-indigo-500"}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="flex items-center gap-2 px-3 py-2 bg-red-500/10 border border-red-500/20 rounded-lg">
            <AlertTriangle size={12} className="text-red-400 flex-shrink-0" />
            <p className="text-xs text-red-300 flex-1">{error}</p>
            <button onClick={() => setError("")} className="text-red-400 hover:text-red-300"><X size={12} /></button>
          </div>
        )}

        {/* ── EDITOR AREA ─────────────────────────────── */}
        {!allSubmitted && (
          showEditor ? (
            <div className="space-y-3 bg-white/[0.03] rounded-xl p-4 border border-white/10 animate-fade-in">
              <p className="text-xs font-medium text-slate-400">{editingId ? "Edit Objective" : "New Objective"}</p>
              <Suspense fallback={<div className="h-24 bg-white/5 rounded-xl animate-pulse" />}>
                <MiniRTE content={editorContent} onChange={setEditorContent} placeholder="Describe your objective…" minHeight="80px" />
              </Suspense>
              {/* ── EXPLICIT ACTION BUTTONS ── */}
              <div className="flex items-center justify-end gap-2 pt-1">
                <button onClick={handleCancel} className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-all border border-transparent hover:border-white/10">
                  <Undo2 size={12} /> Cancel
                </button>
                <button onClick={handleSave} disabled={saving}
                  className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg text-white bg-indigo-500 hover:bg-indigo-400 transition-all disabled:opacity-50 shadow-md shadow-indigo-500/20"
                >
                  {saving ? <div className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <Save size={12} />}
                  {editingId ? "Save Changes" : "Add Objective"}
                </button>
              </div>
            </div>
          ) : (
            <button onClick={() => { setShowEditor(true); setError(""); }}
              className="flex items-center gap-2 px-4 py-3 bg-white/[0.03] border border-dashed border-white/15 rounded-xl text-sm text-slate-500 hover:text-slate-200 hover:bg-white/[0.06] hover:border-indigo-500/40 transition-all group"
            >
              <Plus size={15} className="text-indigo-400 group-hover:text-indigo-300" /> Add an objective...
            </button>
          )
        )}

        {/* ── TASK LIST ───────────────────────────────── */}
        <div className="flex flex-col gap-1 flex-1 overflow-auto">
          {!mounted ? (
            <div className="flex-1 flex items-center justify-center"><div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" /></div>
          ) : tasks.length === 0 && !showEditor ? (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-600 py-8">
              <FileText size={28} className="mb-2 text-slate-700" />
              <p className="text-sm">No objectives yet</p>
              <p className="text-xs text-slate-700 mt-0.5">Click "Add an objective" above to start</p>
            </div>
          ) : tasks.map(task => (
            <div key={task.id} className={`flex items-start gap-3 px-3 py-2.5 rounded-xl group transition-all ${
              task.done ? "opacity-50" :
              allSubmitted ? "" :
              "hover:bg-white/5"
            }`}>
              {/* Toggle */}
              <button onClick={() => handleToggle(task.id)} className="mt-0.5 flex-shrink-0" disabled={allSubmitted}>
                {task.done
                  ? <CheckCircle2 size={17} className="text-emerald-400" />
                  : <Circle size={17} className={allSubmitted ? "text-slate-700" : "text-slate-600 group-hover:text-slate-400 transition-colors"} />
                }
              </button>

              {/* Content */}
              <div className={`flex-1 text-sm leading-relaxed [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_p]:my-0.5 [&_a]:text-indigo-400 [&_a]:underline ${
                task.done ? "line-through text-slate-600 [&_*]:line-through" : "text-slate-200"
              }`} dangerouslySetInnerHTML={{ __html: task.html }} />

              {/* Actions */}
              {!allSubmitted && !task.submitted ? (
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                  <button onClick={() => handleEdit(task)} className="p-1 text-slate-600 hover:text-indigo-400 transition-colors" title="Edit">
                    <Pencil size={13} />
                  </button>
                  <button onClick={() => handleDelete(task.id)} className="p-1 text-slate-600 hover:text-red-400 transition-colors" title="Delete">
                    <Trash2 size={13} />
                  </button>
                </div>
              ) : (
                <Lock size={11} className="text-slate-700 flex-shrink-0 mt-1" />
              )}
            </div>
          ))}
        </div>

        {/* ── SUBMIT ALL BUTTON ───────────────────────── */}
        {mounted && tasks.length > 0 && !allSubmitted && (
          <div className="border-t border-white/10 pt-3">
            {confirmSubmit ? (
              <div className="space-y-3">
                <div className="flex items-start gap-2.5 px-3.5 py-2.5 bg-amber-500/5 border border-amber-500/15 rounded-lg">
                  <AlertTriangle size={13} className="text-amber-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs text-amber-300 font-semibold">Confirm Submission</p>
                    <p className="text-[11px] text-amber-400/60 mt-0.5">Once submitted, objectives cannot be edited or deleted. This action is irreversible.</p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <button onClick={() => setConfirmSubmit(false)} className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-all">
                    <Undo2 size={11} /> Cancel
                  </button>
                  <button onClick={handleSubmitAll} disabled={submitting}
                    className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-indigo-500 hover:bg-indigo-400 text-white rounded-lg transition-all disabled:opacity-50 shadow-md shadow-indigo-500/20"
                  >
                    {submitting ? <div className="w-3 h-3 border-2 border-white/40 border-t-white rounded-full animate-spin" /> : <Send size={11} />}
                    Yes, Submit All
                  </button>
                </div>
              </div>
            ) : (
              <button onClick={() => setConfirmSubmit(true)}
                className="w-full flex items-center justify-center gap-2 py-2.5 text-xs font-semibold text-indigo-300 bg-indigo-500/10 border border-indigo-500/20 rounded-xl hover:bg-indigo-500/20 hover:border-indigo-500/30 transition-all"
              >
                <Send size={12} /> Submit All Objectives
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
