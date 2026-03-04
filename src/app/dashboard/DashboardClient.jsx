"use client";
import { useMemo, useState, useEffect } from "react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Users, Flame, CalendarCheck, TrendingUp } from "lucide-react";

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

export default function DashboardClient() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchLeads() {
      try {
        const res = await fetch("/api/leads");
        if (res.ok) {
          const data = await res.json();
          setLeads(data);
        }
      } catch (err) {
        console.error("Failed to fetch leads for dashboard:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchLeads();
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
