"use client";
import dynamic from "next/dynamic";
import { useSession } from "next-auth/react";
import { useState, useEffect } from "react";
import { format } from "date-fns";
import { Clock, Users } from "lucide-react";

const CheckInCard = dynamic(() => import("@/components/attendance/CheckInCard"), { ssr: false });
const ObjectivesPanel = dynamic(() => import("@/components/attendance/ObjectivesPanel"), { ssr: false });
const WeeklyGoals = dynamic(() => import("@/components/attendance/WeeklyGoals"), { ssr: false });

const statusConfig = {
  idle: { bg: "bg-slate-500/20", text: "text-slate-400", label: "Not Checked In" },
  in: { bg: "bg-emerald-500/20", text: "text-emerald-400", label: "Working" },
  break: { bg: "bg-amber-500/20", text: "text-amber-400", label: "On Break" },
  out: { bg: "bg-slate-500/20", text: "text-slate-400", label: "Checked Out" },
};

function formatTime(secs) {
  if (!secs) return "0h 0m";
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  return `${h}h ${m}m`;
}

export default function AttendanceClient() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin" || session?.user?.role === "owner";
  const [teamData, setTeamData] = useState([]);
  const [teamLoading, setTeamLoading] = useState(false);

  // Fetch real team data for admin
  useEffect(() => {
    if (!isAdmin) return;
    const today = format(new Date(), "yyyy-MM-dd");
    setTeamLoading(true);
    async function loadTeam() {
      try {
        const res = await fetch(`/api/attendance?date=${today}&all=true`);
        if (res.ok) {
          const data = await res.json();
          setTeamData(data);
        }
      } catch (err) {
        console.error("Failed to load team data:", err);
      } finally {
        setTeamLoading(false);
      }
    }
    loadTeam();
  }, [isAdmin]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-white">Attendance & Objectives</h1>
        <p className="text-slate-400 text-sm mt-0.5">Track your time, daily goals & weekly targets</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Punch in/out */}
        <CheckInCard />
        {/* Daily objectives */}
        <ObjectivesPanel />
        {/* Weekly goals */}
        <div className="flex flex-col gap-4">
          <WeeklyGoals />
          {/* Mini summary card */}
          <div className="glass rounded-2xl p-4">
            <p className="text-xs text-slate-500 uppercase tracking-wider mb-3">Quick Tips</p>
            <ul className="space-y-2 text-xs text-slate-400">
              <li className="flex gap-2"><span className="text-emerald-400">•</span> Punch in at the start of your work session</li>
              <li className="flex gap-2"><span className="text-amber-400">•</span> Take breaks to stay productive</li>
              <li className="flex gap-2"><span className="text-violet-400">•</span> Set weekly goals every Monday morning</li>
              <li className="flex gap-2"><span className="text-indigo-400">•</span> Check off daily objectives as you complete them</li>
            </ul>
          </div>
        </div>
      </div>

      {isAdmin && (
        <div className="glass rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-2">
            <Users size={14} /> Team Overview (Live)
          </h2>
          {teamLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : teamData.length === 0 ? (
            <p className="text-slate-500 text-sm py-4 text-center">No team attendance data for today</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {teamData.map((att) => {
                const s = statusConfig[att.status] || statusConfig.idle;
                const user = att.users;
                return (
                  <div key={att.id} className="bg-white/5 rounded-xl p-4 flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-indigo-500/20 flex items-center justify-center text-sm font-semibold text-indigo-300 flex-shrink-0">
                      {user?.name?.[0]?.toUpperCase() || "U"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-200 truncate">{user?.name || user?.email || "Unknown"}</p>
                      <p className="text-xs text-slate-500">{formatTime(att.elapsed_seconds)}</p>
                    </div>
                    <span className={`text-[10px] font-semibold px-2 py-1 rounded-full ${s.bg} ${s.text}`}>
                      {s.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
