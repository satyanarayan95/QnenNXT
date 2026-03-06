"use client";
import { useState, useEffect, useMemo } from "react";
import { useSession } from "next-auth/react";
import { Shield, AlertTriangle, Activity, Clock, Filter, Download, Users, Target, FileText, LogIn, LogOut } from "lucide-react";
import { format } from "date-fns";

const TABS = ["All", "Suspicious", "Leads", "Attendance", "Objectives"];

const ACTION_LABELS = {
  LOGIN: { label: "Login", icon: LogIn, color: "text-emerald-400" },
  LOGOUT: { label: "Logout", icon: LogOut, color: "text-slate-400" },
  LEAD_ADD: { label: "Lead Added", icon: Users, color: "text-indigo-400" },
  LEAD_EDIT: { label: "Lead Edited", icon: Users, color: "text-blue-400" },
  LEAD_DELETE: { label: "Lead Deleted", icon: Users, color: "text-red-400" },
  LEAD_EXPORT: { label: "Lead Export", icon: Download, color: "text-red-400" },
  LEAD_MASS_IMPORT: { label: "Mass Import", icon: Users, color: "text-violet-400" },
  LEAD_DUPLICATE_ATTEMPT: { label: "Duplicate Attempt", icon: AlertTriangle, color: "text-amber-400" },
  ATTENDANCE_IN: { label: "Punch In", icon: Clock, color: "text-emerald-400" },
  ATTENDANCE_OUT: { label: "Punch Out", icon: Clock, color: "text-slate-400" },
  ATTENDANCE_BREAK: { label: "Break Toggle", icon: Clock, color: "text-amber-400" },
  OBJECTIVE_ADD: { label: "Objective Added", icon: FileText, color: "text-indigo-400" },
  OBJECTIVE_COMPLETE: { label: "Objective Done", icon: FileText, color: "text-emerald-400" },
  OBJECTIVE_SUBMIT: { label: "Objectives Submitted", icon: FileText, color: "text-violet-400" },
  WEEKLY_GOAL_SUBMIT: { label: "Weekly Goals Submitted", icon: Target, color: "text-violet-400" },
  WEEKLY_REVIEW_SUBMIT: { label: "Weekly Review Submitted", icon: Target, color: "text-amber-400" },
};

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
        const typeMap = { All: "all", Suspicious: "suspicious", Leads: "leads", Attendance: "attendance", Objectives: "objectives" };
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
    const logins = logs.filter(l => l.action === "LOGIN").length;
    const objectiveActions = logs.filter(l => l.action?.startsWith("OBJECTIVE") || l.action?.startsWith("WEEKLY")).length;
    const warnings = logs.filter(l => l.flag === "warning").length;
    const alerts = logs.filter(l => l.flag === "alert").length;
    return { total, logins, objectiveActions, warnings, alerts };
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
          <p className="text-slate-400 text-sm mt-0.5">Track BDE actions — logins, objectives, leads, attendance</p>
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
          { label: "Logins", value: stats.logins, icon: LogIn, color: "text-emerald-400" },
          { label: "Objectives", value: stats.objectiveActions, icon: Target, color: "text-violet-400" },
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
                    <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto" />
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-12 text-slate-500">No activity found</td>
                </tr>
              ) : (
                logs.map(log => {
                  const actionInfo = ACTION_LABELS[log.action] || { label: log.action, icon: Activity, color: "text-slate-400" };
                  const ActionIcon = actionInfo.icon;
                  return (
                    <tr
                      key={log.id}
                      className={`border-b border-white/5 transition-colors ${
                        log.flag === "alert" ? "bg-red-500/5" : log.flag === "warning" ? "bg-amber-500/5" : "hover:bg-white/3"
                      }`}
                    >
                      <td className="px-4 py-3 text-slate-400 whitespace-nowrap text-xs">
                        {log.created_at ? format(new Date(log.created_at), "HH:mm:ss") : "-"}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-slate-200 text-xs font-medium">{log.user_name || log.user_email}</p>
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[10px] font-medium bg-white/5 ${actionInfo.color}`}>
                          <ActionIcon size={10} />
                          {actionInfo.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-400 text-xs max-w-xs truncate">
                        {log.details ? formatDetails(log.details) : "-"}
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// Format details object into readable string
function formatDetails(details) {
  if (typeof details === "string") return details;
  const entries = Object.entries(details);
  if (entries.length === 0) return "-";
  return entries
    .filter(([k]) => k !== "timestamp")
    .map(([k, v]) => `${k}: ${v}`)
    .join(", ");
}
