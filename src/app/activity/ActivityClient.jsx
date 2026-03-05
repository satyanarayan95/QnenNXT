"use client";
import { useState, useEffect, useMemo } from "react";
import { useSession } from "next-auth/react";
import { Shield, AlertTriangle, Activity, Clock, Filter, Download, Users } from "lucide-react";
import { format } from "date-fns";

const TABS = ["All", "Suspicious", "Leads", "Attendance"];

export default function ActivityClient() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin" || session?.user?.role === "owner";
  const [logs, setLogs] = useState([]);
  const [activeTab, setActiveTab] = useState("All");
  const [dateFilter, setDateFilter] = useState(format(new Date(), "yyyy-MM-dd"));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!isAdmin) return;
    async function load() {
      setLoading(true);
      try {
        const typeMap = { All: "all", Suspicious: "suspicious", Leads: "leads", Attendance: "attendance" };
        const type = typeMap[activeTab] || "all";
        const res = await fetch(`/api/activity?date=${dateFilter}&type=${type}`);
        if (res.ok) {
          const data = await res.json();
          setLogs(data);
        }
      } catch (err) {
        console.error("Failed to load activity:", err);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [isAdmin, activeTab, dateFilter]);

  const stats = useMemo(() => {
    const total = logs.length;
    const duplicates = logs.filter(l => l.action === "LEAD_DUPLICATE_ATTEMPT").length;
    const exports = logs.filter(l => l.action === "LEAD_EXPORT").length;
    const warnings = logs.filter(l => l.flag === "warning").length;
    const alerts = logs.filter(l => l.flag === "alert").length;
    return { total, duplicates, exports, warnings, alerts };
  }, [logs]);

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <Shield size={48} className="mx-auto text-red-400 mb-4" />
          <p className="text-lg text-slate-300">Admin access required</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Activity size={20} className="text-indigo-400" /> Activity Monitor
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">Track BDE actions, detect suspicious behavior</p>
        </div>
        <input
          type="date"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500/50"
        />
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {[
          { label: "Total Actions", value: stats.total, icon: Activity, color: "text-slate-200" },
          { label: "Duplicates", value: stats.duplicates, icon: AlertTriangle, color: "text-amber-400" },
          { label: "Exports", value: stats.exports, icon: Download, color: "text-red-400" },
          { label: "Warnings", value: stats.warnings, icon: AlertTriangle, color: "text-amber-400" },
          { label: "Alerts", value: stats.alerts, icon: Shield, color: "text-red-400" },
        ].map(kpi => (
          <div key={kpi.label} className="glass rounded-xl px-4 py-3">
            <div className="flex items-center gap-1.5 mb-1">
              <kpi.icon size={12} className="text-slate-500" />
              <p className="text-xs text-slate-500">{kpi.label}</p>
            </div>
            <p className={`text-xl font-bold ${kpi.color}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-2">
        <Filter size={13} className="text-slate-500" />
        {TABS.map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
              activeTab === tab
                ? "gradient-brand text-white"
                : "bg-white/5 text-slate-400 hover:text-slate-200 border border-white/10"
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Activity Table */}
      <div className="glass rounded-2xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10">
                <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium">Time</th>
                <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium">User</th>
                <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium">Action</th>
                <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium">Details</th>
                <th className="text-left px-4 py-3 text-xs text-slate-500 font-medium">Flag</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={5} className="text-center py-12">
                    <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-slate-500">No activity found</td>
                </tr>
              ) : (
                logs.map(log => (
                  <tr
                    key={log.id}
                    className={`border-b border-white/5 transition-colors ${
                      log.flag === "alert" ? "bg-red-500/5" : log.flag === "warning" ? "bg-amber-500/5" : "hover:bg-white/3"
                    }`}
                  >
                    <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                      {log.created_at ? format(new Date(log.created_at), "HH:mm:ss") : "-"}
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-200 text-xs">{log.user_name || log.user_email}</p>
                      <p className="text-slate-500 text-[10px]">{log.role}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-white/5 text-slate-300">
                        {log.action}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-400 text-xs max-w-xs truncate">
                      {log.details ? JSON.stringify(log.details).slice(0, 100) : "-"}
                    </td>
                    <td className="px-4 py-3">
                      {log.flag === "alert" && (
                        <span className="text-red-400 text-xs font-semibold flex items-center gap-1">
                          <Shield size={11} /> Alert
                        </span>
                      )}
                      {log.flag === "warning" && (
                        <span className="text-amber-400 text-xs font-semibold flex items-center gap-1">
                          <AlertTriangle size={11} /> Warning
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
