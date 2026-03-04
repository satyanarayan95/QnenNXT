"use client";
import { useState, useEffect, lazy, Suspense } from "react";
import { Plus, Trash2, CheckCircle2, Circle } from "lucide-react";
import { format } from "date-fns";

const MiniRTE = lazy(() => import("@/components/shared/MiniRTE"));

export default function ObjectivesPanel() {
  const today = format(new Date(), "yyyy-MM-dd");
  const [tasks, setTasks] = useState([]);
  const [showEditor, setShowEditor] = useState(false);
  const [editorContent, setEditorContent] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [mounted, setMounted] = useState(false);

  // Fetch objectives from API
  useEffect(() => {
    setMounted(true);
    async function load() {
      try {
        const res = await fetch(`/api/objectives?date=${today}`);
        if (res.ok) {
          const data = await res.json();
          setTasks(data);
        }
      } catch (err) {
        console.error("Failed to load objectives:", err);
      }
    }
    load();
  }, [today]);

  const addOrUpdateTask = async () => {
    const plain = editorContent.replace(/<[^>]*>/g, "").trim();
    if (!plain) return;

    try {
      if (editingId !== null) {
        // Update existing objective
        const res = await fetch("/api/objectives", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: editingId, html: editorContent }),
        });
        if (res.ok) {
          const updated = await res.json();
          setTasks(tasks.map(t => t.id === editingId ? updated : t));
        }
        setEditingId(null);
      } else {
        // Add new objective
        const res = await fetch("/api/objectives", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ html: editorContent, date: today }),
        });
        if (res.ok) {
          const newTask = await res.json();
          setTasks([...tasks, newTask]);
        }
      }
    } catch (err) {
      console.error("Save objective error:", err);
    }

    setEditorContent("");
    setShowEditor(false);
  };

  const startEdit = (task) => {
    setEditingId(task.id);
    setEditorContent(task.html);
    setShowEditor(true);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditorContent("");
    setShowEditor(false);
  };

  const toggle = async (id) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    try {
      const res = await fetch("/api/objectives", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, done: !task.done }),
      });
      if (res.ok) {
        const updated = await res.json();
        setTasks(tasks.map(t => t.id === id ? updated : t));
      }
    } catch (err) {
      console.error("Toggle objective error:", err);
    }
  };

  const remove = async (id) => {
    try {
      const res = await fetch(`/api/objectives?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setTasks(tasks.filter(t => t.id !== id));
      }
    } catch (err) {
      console.error("Delete objective error:", err);
    }
  };

  const completed = tasks.filter(t => t.done).length;
  const pct = tasks.length > 0 ? Math.round((completed / tasks.length) * 100) : 0;
  const pctColor = pct >= 80 ? "bg-emerald-500" : pct >= 50 ? "bg-amber-500" : "bg-indigo-500";

  return (
    <div className="glass rounded-2xl p-6 flex flex-col gap-4 h-full">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Daily Objectives</h2>
        {mounted && <span className="text-xs font-semibold text-slate-400">{completed}/{tasks.length}</span>}
      </div>

      {/* Progress bar */}
      {tasks.length > 0 && (
        <div>
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="text-slate-400">Progress</span>
            <span className={`font-semibold ${pct >= 80 ? "text-emerald-400" : pct >= 50 ? "text-amber-400" : "text-indigo-400"}`}>{pct}%</span>
          </div>
          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div className={`h-full rounded-full transition-all duration-500 ${pctColor}`} style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}

      {/* RTE Editor area */}
      {showEditor ? (
        <div className="space-y-2 animate-fade-in">
          <Suspense fallback={<div className="h-20 bg-white/5 rounded-xl animate-pulse" />}>
            <MiniRTE
              content={editorContent}
              onChange={setEditorContent}
              placeholder="Describe your objective (use bold, lists, links...)..."
              minHeight="80px"
            />
          </Suspense>
          <div className="flex gap-2 justify-end">
            <button onClick={cancelEdit} className="px-3 py-1.5 text-xs text-slate-400 hover:text-slate-200 transition-colors">
              Cancel
            </button>
            <button
              onClick={addOrUpdateTask}
              className="px-4 py-1.5 text-xs font-medium gradient-brand text-white rounded-lg hover:opacity-90 transition-opacity"
            >
              {editingId ? "Update" : "Add Objective"}
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setShowEditor(true)}
          className="flex items-center gap-2 px-3 py-2.5 bg-white/5 border border-dashed border-white/15 rounded-xl text-sm text-slate-400 hover:text-slate-200 hover:bg-white/8 hover:border-indigo-500/40 transition-all"
        >
          <Plus size={15} /> Add an objective...
        </button>
      )}

      {/* Task list */}
      <div className="flex flex-col gap-1.5 flex-1 overflow-auto">
        {!mounted ? (
          <div className="flex-1 flex items-center justify-center">
            <div className="w-5 h-5 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : tasks.length === 0 && !showEditor ? (
          <div className="flex-1 flex items-center justify-center text-slate-600 text-sm py-8">
            No objectives yet — click above to add
          </div>
        ) : (
          tasks.map(task => (
            <div
              key={task.id}
              className={`flex items-start gap-3 p-3 rounded-xl group transition-all ${
                task.done ? "opacity-50" : "hover:bg-white/5"
              }`}
            >
              <button onClick={() => toggle(task.id)} className="mt-0.5 flex-shrink-0">
                {task.done
                  ? <CheckCircle2 size={18} className="text-emerald-400" />
                  : <Circle size={18} className="text-slate-500 group-hover:text-slate-300 transition-colors" />
                }
              </button>
              <div
                onClick={() => !task.done && startEdit(task)}
                className={`flex-1 text-sm cursor-pointer [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_p]:my-0.5 [&_a]:text-indigo-400 [&_a]:underline ${
                  task.done ? "line-through text-slate-500 [&_*]:line-through" : "text-slate-200"
                }`}
                dangerouslySetInnerHTML={{ __html: task.html }}
              />
              <button
                onClick={() => remove(task.id)}
                className="opacity-0 group-hover:opacity-100 text-slate-600 hover:text-red-400 transition-all flex-shrink-0 mt-0.5"
              >
                <Trash2 size={14} />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
