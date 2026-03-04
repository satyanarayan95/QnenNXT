"use client";
import { useState, useEffect, lazy, Suspense } from "react";
import { format, startOfWeek, addDays, isSameDay } from "date-fns";
import { CheckCircle2, Circle, Target, ChevronDown, ChevronUp } from "lucide-react";

const MiniRTE = lazy(() => import("@/components/shared/MiniRTE"));

export default function WeeklyGoals() {
  const today = new Date();
  const weekStart = startOfWeek(today, { weekStartsOn: 1 });
  const days = Array.from({ length: 5 }, (_, i) => addDays(weekStart, i));
  const weekStartStr = format(weekStart, "yyyy-MM-dd");

  const [weekGoal, setWeekGoal] = useState("");
  const [dayGoals, setDayGoals] = useState({});
  const [expanded, setExpanded] = useState(true);
  const [mounted, setMounted] = useState(false);

  // Fetch weekly goals from API
  useEffect(() => {
    setMounted(true);
    async function load() {
      try {
        const res = await fetch(`/api/weekly-goals?weekStart=${weekStartStr}`);
        if (res.ok) {
          const data = await res.json();
          setWeekGoal(data.week_goal || data.weekGoal || "");
          setDayGoals(data.day_goals || data.dayGoals || {});
        }
      } catch (err) {
        console.error("Failed to load weekly goals:", err);
      }
    }
    load();
  }, [weekStartStr]);

  const persist = async (wg, dg) => {
    try {
      await fetch("/api/weekly-goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ weekStart: weekStartStr, weekGoal: wg, dayGoals: dg }),
      });
    } catch (err) {
      console.error("Save weekly goals error:", err);
    }
  };

  const updateWeekGoal = (html) => {
    setWeekGoal(html);
    persist(html, dayGoals);
  };

  const toggleDay = (dateStr) => {
    const updated = { ...dayGoals, [dateStr]: !dayGoals[dateStr] };
    setDayGoals(updated);
    persist(weekGoal, updated);
  };

  const completedDays = days.filter(d => dayGoals[format(d, "yyyy-MM-dd")]).length;

  return (
    <div className="glass rounded-2xl p-6 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Target size={16} className="text-violet-400" />
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Weekly Goals</h2>
        </div>
        <button onClick={() => setExpanded(!expanded)} className="text-slate-500 hover:text-slate-300 transition-colors">
          {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
      </div>

      {expanded && (
        <>
          {/* Week goal RTE */}
          <div>
            <label className="text-xs text-slate-500 mb-1.5 block">This week I want to...</label>
            <Suspense fallback={<div className="h-20 bg-white/5 rounded-xl animate-pulse" />}>
              <MiniRTE
                content={weekGoal}
                onChange={updateWeekGoal}
                placeholder="e.g. Close 3 deals, follow up with 10 leads..."
                minHeight="60px"
              />
            </Suspense>
          </div>

          {/* Week preview */}
          {weekGoal && weekGoal !== "<p></p>" && (
            <div className="bg-white/3 rounded-lg p-3">
              <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">Goal Preview</p>
              <div
                className="text-xs text-slate-300 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_p]:my-0.5 [&_a]:text-indigo-400 [&_a]:underline [&_strong]:font-semibold [&_strong]:text-white"
                dangerouslySetInnerHTML={{ __html: weekGoal }}
              />
            </div>
          )}

          {/* Week strip */}
          {mounted && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs text-slate-500">Daily completion</label>
                <span className="text-xs text-violet-400 font-semibold">{completedDays}/5 days</span>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {days.map(day => {
                  const dateStr = format(day, "yyyy-MM-dd");
                  const isToday = isSameDay(day, today);
                  const done = dayGoals[dateStr];
                  const isPast = day < today && !isToday;
                  return (
                    <button
                      key={dateStr}
                      onClick={() => toggleDay(dateStr)}
                      className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border transition-all ${
                        done
                          ? "bg-violet-500/20 border-violet-500/40 text-violet-300"
                          : isToday
                          ? "border-indigo-500/50 bg-indigo-500/10 text-slate-300"
                          : isPast
                          ? "border-white/5 bg-white/3 text-slate-600"
                          : "border-white/10 bg-white/5 text-slate-400"
                      }`}
                    >
                      <span className="text-[10px] font-medium uppercase">{format(day, "EEE")}</span>
                      {done
                        ? <CheckCircle2 size={16} className="text-violet-400" />
                        : <Circle size={16} className={isToday ? "text-indigo-400" : "text-slate-600"} />
                      }
                      <span className="text-[10px]">{format(day, "d")}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Progress */}
          {mounted && (
            <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full bg-violet-500 transition-all duration-500"
                style={{ width: `${(completedDays / 5) * 100}%` }}
              />
            </div>
          )}
        </>
      )}
    </div>
  );
}
