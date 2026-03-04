"use client";
import dynamic from "next/dynamic";
import { useSession } from "next-auth/react";

const CheckInCard = dynamic(() => import("@/components/attendance/CheckInCard"), { ssr: false });
const ObjectivesPanel = dynamic(() => import("@/components/attendance/ObjectivesPanel"), { ssr: false });
const WeeklyGoals = dynamic(() => import("@/components/attendance/WeeklyGoals"), { ssr: false });

export default function AttendanceClient() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";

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
          <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4">Team Overview (Admin View)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              { name: "Your BDE", status: "Working", time: "3h 42m", objectives: "2/4" },
            ].map((bde, i) => (
              <div key={i} className="bg-white/5 rounded-xl p-4 flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-indigo-500/20 flex items-center justify-center text-sm font-semibold text-indigo-300">
                  {bde.name[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-200 truncate">{bde.name}</p>
                  <p className="text-xs text-slate-500">{bde.time} · {bde.objectives} objectives</p>
                </div>
                <span className={`text-[10px] font-semibold px-2 py-1 rounded-full ${
                  bde.status === "Working"
                    ? "bg-emerald-500/20 text-emerald-400"
                    : "bg-slate-500/20 text-slate-400"
                }`}>
                  {bde.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
