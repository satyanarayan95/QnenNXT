"use client";
import dynamic from "next/dynamic";
import { useSession } from "next-auth/react";
import { Clock, ArrowRight, Shield } from "lucide-react";
import Link from "next/link";

const CheckInCard = dynamic(() => import("@/components/attendance/CheckInCard"), { ssr: false });
const ObjectivesPanel = dynamic(() => import("@/components/attendance/ObjectivesPanel"), { ssr: false });
const WeeklyGoals = dynamic(() => import("@/components/attendance/WeeklyGoals"), { ssr: false });

export default function AttendanceClient() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin" || session?.user?.role === "owner";

  // Admin users don't use attendance — redirect to team monitor
  if (isAdmin) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] animate-fade-in">
        <div className="glass rounded-2xl p-8 max-w-md text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-indigo-500/20 flex items-center justify-center mx-auto">
            <Shield size={24} className="text-indigo-400" />
          </div>
          <h2 className="text-lg font-semibold text-white">Admin Account</h2>
          <p className="text-sm text-slate-400 leading-relaxed">
            Attendance tracking is for BDE users. As an admin, you can monitor your team's attendance and performance from the Team Monitor.
          </p>
          <Link
            href="/team"
            className="inline-flex items-center gap-2 px-5 py-2.5 gradient-brand text-white rounded-xl text-sm font-semibold hover:opacity-90 transition-all"
          >
            Go to Team Monitor <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-white">Attendance & Objectives</h1>
        <p className="text-slate-400 text-sm mt-0.5">Track your time, daily goals & weekly targets</p>
      </div>

      {/* Main grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Punch in/out — takes center stage */}
        <div className="lg:col-span-5">
          <CheckInCard />
        </div>

        {/* Daily objectives */}
        <div className="lg:col-span-7">
          <ObjectivesPanel />
        </div>
      </div>

      {/* Weekly goals — full width */}
      <WeeklyGoals />
    </div>
  );
}
