"use client";
import { useMemo, useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Users, Flame, CalendarCheck, TrendingUp, Clock, Target, CheckCircle2 } from "lucide-react";
import { format } from "date-fns";

const STATUS_COLORS = {
  New: "#6366f1", Contacted: "#f59e0b", Connected: "#10b981",
  "Meeting Scheduled": "#8b5cf6", Converted: "#22d3ee", Dead: "#64748b"
};
const QUALITY_COLORS = { Hot: "#ef4444", Warm: "#f59e0b", Cold: "#38bdf8" };

const CustomTooltip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="glass px-3 py-2 rounded-xl text-xs">
      <p className="text-slate-300 font-medium mb-1">{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ color: p.fill || p.stroke }}>{p.name}: {p.value}</p>
      ))}
    </div>
  );
};

const statusConfig = {
  idle: { text: "text-slate-400", label: "Idle" },
  in: { text: "text-emerald-400", label: "Working" },
  break: { text: "text-amber-400", label: "Break" },
  out: { text: "text-slate-400", label: "Out" },
};

export default function DashboardClient() {
  const [leads, setLeads] = useState([]);
  const [teamAttendance, setTeamAttendance] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [leadsRes, attRes] = await Promise.all([
          fetch("/api/leads"),
          fetch(`/api/attendance?date=${format(new Date(), "yyyy-MM-dd")}&all=true`),
        ]);
        if (leadsRes.ok) setLeads(await leadsRes.json());
        if (attRes.ok) setTeamAttendance(await attRes.json());
      } catch (err) {
        console.error("Failed to fetch dashboard data:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const stats = useMemo(() => {
    const total = leads.length;
    const hot = leads.filter(l => l.leadQuality === "Hot").length;
    const meetings = leads.filter(l => l.meetingScheduled === "Yes").length;
    const converted = leads.filter(l => l.leadStatus === "Converted").length;
    const convRate = total > 0 ? Math.round((converted / total) * 100) : 0;

    const byStatus = Object.entries(
      leads.reduce((acc, l) => { acc[l.leadStatus || "New"] = (acc[l.leadStatus || "New"] || 0) + 1; return acc; }, {})
    ).map(([name, value]) => ({ name, value }));

    const byQuality = Object.entries(
      leads.reduce((acc, l) => {
        if (l.leadQuality) acc[l.leadQuality] = (acc[l.leadQuality] || 0) + 1;
        return acc;
      }, {})
    ).map(([name, value]) => ({ name, value }));

    return { total, hot, meetings, convRate, byStatus, byQuality };
  }, [leads]);

  const teamStats = useMemo(() => {
    const punchedIn = teamAttendance.filter(a => a.status === "in" || a.status === "break").length;
    const totalTeam = teamAttendance.length;
    const avgHours = totalTeam > 0
      ? (teamAttendance.reduce((sum, a) => sum + (a.elapsed_seconds || 0), 0) / totalTeam / 3600).toFixed(1)
      : "0.0";
    return { punchedIn, totalTeam, avgHours };
  }, [teamAttendance]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-xl font-bold text-white">Dashboard</h1>
        <p className="text-slate-400 text-sm">Admin overview of your BDE performance</p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Leads", value: loading ? "..." : stats.total, icon: Users, color: "text-indigo-400", bg: "bg-indigo-500/10 border-indigo-500/20" },
          { label: "Hot Leads", value: loading ? "..." : stats.hot, icon: Flame, color: "text-red-400", bg: "bg-red-500/10 border-red-500/20" },
          { label: "Meetings", value: loading ? "..." : stats.meetings, icon: CalendarCheck, color: "text-violet-400", bg: "bg-violet-500/10 border-violet-500/20" },
          { label: "Conv. Rate", value: loading ? "..." : `${stats.convRate}%`, icon: TrendingUp, color: "text-emerald-400", bg: "bg-emerald-500/10 border-emerald-500/20" },
        ].map(card => (
          <div key={card.label} className={`glass rounded-2xl p-5 border ${card.bg}`}>
            <div className="flex items-start justify-between mb-3">
              <p className="text-xs text-slate-400 uppercase tracking-wider">{card.label}</p>
              <card.icon size={16} className={card.color} />
            </div>
            <p className={`text-3xl font-bold ${card.color}`}>{card.value}</p>
          </div>
        ))}
      </div>

      {/* Team Attendance Summary */}
      <div className="glass rounded-2xl p-5">
        <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
          <Clock size={14} /> Team Attendance — Today
        </h3>
        <div className="grid grid-cols-3 gap-4 mb-4">
          {[
            { label: "Active Now", value: loading ? "..." : teamStats.punchedIn, color: "text-emerald-400" },
            { label: "Total BDEs", value: loading ? "..." : teamStats.totalTeam, color: "text-indigo-400" },
            { label: "Avg Hours", value: loading ? "..." : `${teamStats.avgHours}h`, color: "text-violet-400" },
          ].map(kpi => (
            <div key={kpi.label} className="bg-white/5 rounded-xl p-3 text-center">
              <p className="text-xs text-slate-500 mb-1">{kpi.label}</p>
              <p className={`text-2xl font-bold ${kpi.color}`}>{kpi.value}</p>
            </div>
          ))}
        </div>
        {!loading && teamAttendance.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {teamAttendance.map(att => {
              const s = statusConfig[att.status] || statusConfig.idle;
              const user = att.users;
              const hours = ((att.elapsed_seconds || 0) / 3600).toFixed(1);
              return (
                <div key={att.id} className="flex items-center gap-2 bg-white/3 rounded-lg px-3 py-2">
                  <div className="w-7 h-7 rounded-full bg-indigo-500/20 flex items-center justify-center text-xs font-semibold text-indigo-300 flex-shrink-0">
                    {user?.name?.[0]?.toUpperCase() || "U"}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-slate-200 truncate">{user?.name || "Unknown"}</p>
                    <p className="text-[10px] text-slate-500">{hours}h</p>
                  </div>
                  <span className={`text-[10px] font-semibold ${s.text}`}>{s.label}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Leads by status */}
        <div className="glass rounded-2xl p-5 lg:col-span-2">
          <h3 className="text-sm font-semibold text-slate-300 mb-4">Leads by Status</h3>
          {leads.length > 0 ? (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats.byStatus} barCategoryGap="30%">
                <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} label={false}>
                  {stats.byStatus.map((entry, i) => (
                    <Cell key={i} fill={STATUS_COLORS[entry.name] || "#6366f1"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-slate-500 text-sm">
              {loading ? "Loading..." : "No data yet"}
            </div>
          )}
        </div>

        {/* Quality pie */}
        <div className="glass rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-slate-300 mb-4">Lead Quality Mix</h3>
          {stats.byQuality.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={160}>
                <PieChart>
                  <Pie data={stats.byQuality} cx="50%" cy="50%" innerRadius={40} outerRadius={70} dataKey="value" paddingAngle={3}>
                    {stats.byQuality.map((entry, i) => (
                      <Cell key={i} fill={QUALITY_COLORS[entry.name] || "#6366f1"} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex justify-center gap-4 mt-2">
                {stats.byQuality.map(q => (
                  <div key={q.name} className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full" style={{ background: QUALITY_COLORS[q.name] }} />
                    <span className="text-[10px] text-slate-400">{q.name} ({q.value})</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="h-[200px] flex items-center justify-center text-slate-500 text-sm">
              {loading ? "Loading..." : "No data yet"}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
