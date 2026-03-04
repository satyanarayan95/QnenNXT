"use client";
import { useState, useEffect, useRef } from "react";
import { Play, Square, Coffee, Clock } from "lucide-react";
import { format } from "date-fns";

export default function CheckInCard() {
  const [mounted, setMounted] = useState(false);
  const [status, setStatus] = useState("idle");
  const [punchInTime, setPunchInTime] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [sessions, setSessions] = useState([]);
  const timerRef = useRef(null);
  const today = format(new Date(), "yyyy-MM-dd");

  // Fetch attendance from API on mount
  useEffect(() => {
    setMounted(true);
    async function load() {
      try {
        const res = await fetch(`/api/attendance?date=${today}`);
        if (res.ok) {
          const data = await res.json();
          setStatus(data.status || "idle");
          setSessions(data.sessions || []);
          if (data.punch_in_time) {
            setPunchInTime(new Date(data.punch_in_time).getTime());
            const elapsed = data.elapsed_seconds || Math.floor((Date.now() - new Date(data.punch_in_time).getTime()) / 1000);
            setElapsedSeconds(elapsed > 0 ? elapsed : 0);
          }
        }
      } catch (err) {
        console.error("Failed to load attendance:", err);
      }
    }
    load();
  }, [today]);

  // Timer
  useEffect(() => {
    if (status === "in") {
      timerRef.current = setInterval(() => setElapsedSeconds(s => s + 1), 1000);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [status]);

  const save = async (newStatus, newSessions, pinTime) => {
    try {
      await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: today,
          status: newStatus,
          sessions: newSessions,
          punchInTime: pinTime ? new Date(pinTime).toISOString() : null,
          elapsedSeconds: elapsedSeconds,
        }),
      });
    } catch (err) {
      console.error("Save attendance error:", err);
    }
  };

  const punchIn = () => {
    const now = Date.now();
    setPunchInTime(now);
    setStatus("in");
    const newSessions = [...sessions, { type: "work", start: now, end: null }];
    setSessions(newSessions);
    save("in", newSessions, now);
  };

  const punchOut = () => {
    const now = Date.now();
    const newSessions = sessions.map((s, i) =>
      i === sessions.length - 1 ? { ...s, end: now } : s
    );
    setSessions(newSessions);
    setStatus("out");
    save("out", newSessions, null);
  };

  const toggleBreak = () => {
    if (status === "in") {
      setStatus("break");
      clearInterval(timerRef.current);
      save("break", sessions, punchInTime);
    } else if (status === "break") {
      setStatus("in");
      save("in", sessions, punchInTime);
    }
  };

  const formatTime = (secs) => {
    const h = Math.floor(secs / 3600).toString().padStart(2, "0");
    const m = Math.floor((secs % 3600) / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${h}:${m}:${s}`;
  };

  const statusColors = {
    idle: "text-slate-400",
    in: "text-emerald-400",
    break: "text-amber-400",
    out: "text-slate-400",
  };

  const statusLabels = {
    idle: "Not Checked In",
    in: "Working",
    break: "On Break",
    out: "Checked Out",
  };

  return (
    <div className="glass rounded-2xl p-6 flex flex-col gap-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Today's Attendance</h2>
        <span className={`text-xs font-semibold px-2 py-1 rounded-full bg-white/5 ${statusColors[status]}`}>
          {statusLabels[status]}
        </span>
      </div>

      {/* Big clock */}
      <div className="text-center py-4 min-h-[120px]">
        {mounted ? (
          <>
            <Clock size={28} className="mx-auto mb-2 text-indigo-400/60" />
            <p className="text-4xl font-mono font-bold tracking-tight text-white">
              {format(new Date(), "hh:mm:ss aa")}
            </p>
            <p className="text-slate-500 text-sm mt-1">{format(new Date(), "EEEE, MMMM d")}</p>
          </>
        ) : (
          <div className="animate-pulse space-y-3 flex flex-col items-center">
            <div className="w-7 h-7 rounded-full bg-indigo-500/20"></div>
            <div className="w-48 h-10 rounded-lg bg-slate-700/50"></div>
            <div className="w-32 h-4 rounded bg-slate-700/50"></div>
          </div>
        )}
      </div>

      {/* Elapsed */}
      {(status === "in" || status === "break" || status === "out") && (
        <div className="bg-white/5 rounded-xl p-4 text-center">
          <p className="text-xs text-slate-400 mb-1">Time on desk</p>
          <p className={`text-2xl font-mono font-semibold ${status === "in" ? "text-emerald-400" : "text-slate-300"}`}>
            {formatTime(elapsedSeconds)}
          </p>
        </div>
      )}

      {/* Punch in time */}
      {mounted && punchInTime && (
        <p className="text-xs text-slate-500 text-center">
          Punched in at {format(new Date(punchInTime), "hh:mm aa")}
        </p>
      )}

      {/* Actions */}
      <div className="flex flex-col gap-2">
        {status === "idle" && (
          <button
            onClick={punchIn}
            className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-white font-semibold text-sm transition-all pulse-green"
          >
            <Play size={16} fill="white" /> Punch In
          </button>
        )}

        {(status === "in" || status === "break") && (
          <>
            <button
              onClick={toggleBreak}
              className={`w-full flex items-center justify-center gap-2 py-2.5 rounded-xl font-medium text-sm transition-all ${
                status === "break"
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30"
                  : "bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10"
              }`}
            >
              <Coffee size={15} /> {status === "break" ? "Resume Work" : "Take a Break"}
            </button>
            <button
              onClick={punchOut}
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-red-500/20 text-red-300 border border-red-500/30 hover:bg-red-500/30 font-medium text-sm transition-all"
            >
              <Square size={14} fill="currentColor" /> Punch Out
            </button>
          </>
        )}

        {status === "out" && (
          <div className="text-center py-3">
            <p className="text-sm text-slate-400">✓ You've clocked out for the day</p>
          </div>
        )}
      </div>
    </div>
  );
}
