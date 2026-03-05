"use client";
import { useState, useEffect, useMemo } from "react";
import { useSession } from "next-auth/react";
import { format, startOfWeek, addDays, isSameDay } from "date-fns";
import Link from "next/link";
import {
  Users, Clock, Target, CheckCircle2, Circle,
  Play, Coffee, Calendar, User, Eye, ExternalLink,
  ChevronRight, Database, Activity, BarChart3
} from "lucide-react";

const TABS = ["Overview", "Attendance", "Objectives", "Weekly Goals", "Leads"];

export default function TeamMonitorClient() {
  const { data: session } = useSession();
  const [users, setUsers] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [selectedDate, setSelectedDate] = useState(format(new Date(), "yyyy-MM-dd"));
  const [activeTab, setActiveTab] = useState("Overview");
  const [loading, setLoading] = useState(true);

  // Data states
  const [attendance, setAttendance] = useState(null);
  const [objectives, setObjectives] = useState([]);
  const [weeklyGoals, setWeeklyGoals] = useState(null);
  const [allAttendance, setAllAttendance] = useState([]);
  const [bdeLeads, setBdeLeads] = useState([]);

  // Fetch users list
  useEffect(() => {
    async function loadUsers() {
      try {
        const res = await fetch("/api/users");
        if (res.ok) {
          const data = await res.json();
          setUsers(data);
          // Default to first BDE
          const bdes = data.filter(u => u.role === "bde");
          if (bdes.length > 0) setSelectedUserId(bdes[0].id);
        }
      } catch (err) {
        console.error("Failed to load users:", err);
      }
    }
    loadUsers();
  }, []);

  // Fetch all attendance for team overview
  useEffect(() => {
    async function loadAllAttendance() {
      try {
        const res = await fetch(`/api/attendance?date=${selectedDate}&all=true`);
        if (res.ok) setAllAttendance(await res.json());
      } catch (err) {
        console.error("Failed to load team attendance:", err);
      }
    }
    loadAllAttendance();
  }, [selectedDate]);

  // Fetch all leads (admin sees all)
  useEffect(() => {
    async function loadLeads() {
      try {
        const res = await fetch("/api/leads");
        if (res.ok) setBdeLeads(await res.json());
      } catch (err) {
        console.error("Failed to load leads:", err);
      }
    }
    loadLeads();
  }, []);

  // Fetch selected BDE's data
  useEffect(() => {
    if (!selectedUserId) return;
    setLoading(true);
    async function loadBdeData() {
      try {
        const [attRes, objRes] = await Promise.all([
          fetch(`/api/attendance?date=${selectedDate}&userId=${selectedUserId}`),
          fetch(`/api/objectives?date=${selectedDate}&userId=${selectedUserId}`),
        ]);
        if (attRes.ok) setAttendance(await attRes.json());
        if (objRes.ok) setObjectives(await objRes.json());

        const weekStart = format(startOfWeek(new Date(selectedDate), { weekStartsOn: 1 }), "yyyy-MM-dd");
        const wgRes = await fetch(`/api/weekly-goals?weekStart=${weekStart}&userId=${selectedUserId}`);
        if (wgRes.ok) setWeeklyGoals(await wgRes.json());
      } catch (err) {
        console.error("Failed to load BDE data:", err);
      } finally {
        setLoading(false);
      }
    }
    loadBdeData();
  }, [selectedUserId, selectedDate]);

  const selectedUser = users.find(u => u.id === selectedUserId);
  const bdeUsers = users.filter(u => u.role === "bde");

  // Leads belonging to selected BDE
  const selectedBdeLeads = useMemo(() => {
    return bdeLeads.filter(l => l.ownerId === selectedUserId);
  }, [bdeLeads, selectedUserId]);

  const leadStats = useMemo(() => {
    const total = selectedBdeLeads.length;
    const hot = selectedBdeLeads.filter(l => l.leadQuality === "Hot").length;
    const meetings = selectedBdeLeads.filter(l => l.meetingScheduled === "Yes").length;
    const converted = selectedBdeLeads.filter(l => l.leadStatus === "Converted").length;
    return { total, hot, meetings, converted };
  }, [selectedBdeLeads]);

  const formatTime = (secs) => {
    if (!secs) return "00:00:00";
    const h = Math.floor(secs / 3600).toString().padStart(2, "0");
    const m = Math.floor((secs % 3600) / 60).toString().padStart(2, "0");
    const s = (secs % 60).toString().padStart(2, "0");
    return `${h}:${m}:${s}`;
  };

  const formatHours = (secs) => {
    if (!secs) return "0h 0m";
    return `${Math.floor(secs / 3600)}h ${Math.floor((secs % 3600) / 60)}m`;
  };

  const statusConfig = {
    idle: { bg: "bg-slate-500/20", text: "text-slate-400", label: "Not Checked In", dot: "bg-slate-400" },
    in: { bg: "bg-emerald-500/20", text: "text-emerald-400", label: "Working", dot: "bg-emerald-400 animate-pulse" },
    break: { bg: "bg-amber-500/20", text: "text-amber-400", label: "On Break", dot: "bg-amber-400" },
    out: { bg: "bg-slate-500/20", text: "text-slate-400", label: "Checked Out", dot: "bg-slate-400" },
  };

  // Weekly goals date helpers
  const weekStart = startOfWeek(new Date(selectedDate), { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 5 }, (_, i) => addDays(weekStart, i));
  const dayGoals = weeklyGoals?.day_goals || weeklyGoals?.dayGoals || {};
  const weekGoalHtml = weeklyGoals?.week_goal || weeklyGoals?.weekGoal || "";
  const completedDays = weekDays.filter(d => dayGoals[format(d, "yyyy-MM-dd")]).length;

  const objectivesCompleted = objectives.filter(o => o.done).length;
  const objectivePct = objectives.length > 0 ? Math.round((objectivesCompleted / objectives.length) * 100) : 0;

  const handleSelectBde = (userId) => {
    setSelectedUserId(userId);
    setActiveTab("Overview");
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <Eye size={20} className="text-indigo-400" />
            Team Monitor
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">Click any BDE to view and manage their data</p>
        </div>
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={selectedDate}
            onChange={e => setSelectedDate(e.target.value)}
            className="bg-white/5 border border-white/10 rounded-xl px-3 py-2 text-sm text-slate-200 focus:outline-none focus:border-indigo-500/50"
          />
        </div>
      </div>

      {/* BDE Cards Grid — Clickable */}
      <div className="glass rounded-2xl p-5">
        <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider mb-4 flex items-center gap-2">
          <Users size={14} /> Team Members — {format(new Date(selectedDate), "MMM d, yyyy")}
        </h2>
        {bdeUsers.length === 0 ? (
          <p className="text-slate-500 text-sm py-4 text-center">No BDE users found</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {bdeUsers.map((bde) => {
              const att = allAttendance.find(a => a.user_id === bde.id);
              const s = statusConfig[att?.status] || statusConfig.idle;
              const isSelected = bde.id === selectedUserId;
              const bdeLeadCount = bdeLeads.filter(l => l.ownerId === bde.id).length;

              return (
                <button
                  key={bde.id}
                  onClick={() => handleSelectBde(bde.id)}
                  className={`text-left rounded-xl p-4 flex items-center gap-3 transition-all cursor-pointer group ${
                    isSelected
                      ? "bg-indigo-500/10 ring-1 ring-indigo-500/40 shadow-lg shadow-indigo-500/5"
                      : "bg-white/5 hover:bg-white/8 hover:ring-1 hover:ring-white/10"
                  }`}
                >
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-indigo-500/20 flex items-center justify-center text-sm font-semibold text-indigo-300 flex-shrink-0">
                      {bde.name?.[0]?.toUpperCase() || "U"}
                    </div>
                    <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-slate-900 ${s.dot}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-200 truncate">{bde.name || bde.email}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-slate-500">{formatHours(att?.elapsed_seconds || 0)}</span>
                      <span className="text-[10px] text-slate-600">·</span>
                      <span className="text-[10px] text-slate-500">{bdeLeadCount} leads</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] font-semibold px-2 py-1 rounded-full ${s.bg} ${s.text}`}>
                      {s.label}
                    </span>
                    <ChevronRight size={14} className={`text-slate-600 transition-colors ${isSelected ? "text-indigo-400" : "group-hover:text-slate-400"}`} />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Selected BDE Detail Section */}
      {selectedUser && (
        <>
          {/* BDE Header with Quick Actions */}
          <div className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-indigo-500/20 flex items-center justify-center text-base font-semibold text-indigo-300">
                  {selectedUser.name?.[0]?.toUpperCase() || "U"}
                </div>
                <div>
                  <p className="text-base font-semibold text-white">{selectedUser.name || "Unknown"}</p>
                  <p className="text-xs text-slate-500">{selectedUser.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href="/leads"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs text-slate-300 bg-white/5 border border-white/10 hover:bg-white/8 hover:border-white/20 transition-all"
                >
                  <Database size={13} /> View All Leads <ExternalLink size={10} />
                </Link>
                <Link
                  href="/activity"
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs text-slate-300 bg-white/5 border border-white/10 hover:bg-white/8 hover:border-white/20 transition-all"
                >
                  <Activity size={13} /> Activity Log <ExternalLink size={10} />
                </Link>
              </div>
            </div>

            {/* Quick Stats Row */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4">
              {[
                {
                  label: "Status",
                  value: statusConfig[attendance?.status]?.label || "No Data",
                  color: statusConfig[attendance?.status]?.text || "text-slate-400",
                },
                {
                  label: "Time Today",
                  value: formatHours(attendance?.elapsed_seconds || 0),
                  color: "text-emerald-400",
                },
                {
                  label: "Objectives",
                  value: `${objectivesCompleted}/${objectives.length}`,
                  color: objectivePct >= 80 ? "text-emerald-400" : objectivePct >= 50 ? "text-amber-400" : "text-indigo-400",
                },
                {
                  label: "Total Leads",
                  value: leadStats.total,
                  color: "text-indigo-400",
                },
                {
                  label: "Hot Leads",
                  value: leadStats.hot,
                  color: "text-red-400",
                },
              ].map(stat => (
                <div key={stat.label} className="bg-white/5 rounded-xl p-3 text-center">
                  <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-1">{stat.label}</p>
                  <p className={`text-lg font-bold ${stat.color}`}>{loading ? "..." : stat.value}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Tabs */}
          <div className="flex items-center gap-2 flex-wrap">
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

          {/* Tab Content */}
          {loading ? (
            <div className="glass rounded-2xl h-[200px] flex items-center justify-center">
              <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : (
            <div className="glass rounded-2xl p-6">
              {/* Overview Tab */}
              {activeTab === "Overview" && (
                <div className="space-y-5">
                  {/* Attendance snapshot */}
                  <div>
                    <h3 className="text-xs text-slate-500 uppercase tracking-wider mb-3 flex items-center gap-1.5">
                      <Clock size={12} /> Attendance Today
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div className="bg-white/5 rounded-xl p-3">
                        <p className="text-[10px] text-slate-500 mb-1">Status</p>
                        <p className={`text-sm font-semibold ${statusConfig[attendance?.status]?.text || "text-slate-400"}`}>
                          {statusConfig[attendance?.status]?.label || "No Data"}
                        </p>
                      </div>
                      <div className="bg-white/5 rounded-xl p-3">
                        <p className="text-[10px] text-slate-500 mb-1">Time on Desk</p>
                        <p className="text-sm font-semibold text-emerald-400">{formatTime(attendance?.elapsed_seconds || 0)}</p>
                      </div>
                      <div className="bg-white/5 rounded-xl p-3">
                        <p className="text-[10px] text-slate-500 mb-1">Punch In</p>
                        <p className="text-sm font-semibold text-indigo-400">
                          {attendance?.punch_in_time ? format(new Date(attendance.punch_in_time), "hh:mm aa") : "—"}
                        </p>
                      </div>
                      <div className="bg-white/5 rounded-xl p-3">
                        <p className="text-[10px] text-slate-500 mb-1">Sessions</p>
                        <p className="text-sm font-semibold text-violet-400">{attendance?.sessions?.length || 0}</p>
                      </div>
                    </div>
                  </div>

                  {/* Objectives snapshot */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                        <Target size={12} /> Objectives — {format(new Date(selectedDate), "MMM d")}
                      </h3>
                      <button onClick={() => setActiveTab("Objectives")} className="text-[10px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                        View all <ChevronRight size={10} />
                      </button>
                    </div>
                    {objectives.length === 0 ? (
                      <p className="text-slate-500 text-sm text-center py-4">No objectives set</p>
                    ) : (
                      <div className="space-y-1.5">
                        {objectives.slice(0, 4).map(task => (
                          <div key={task.id} className={`flex items-start gap-2 p-2 rounded-lg ${task.done ? "opacity-50" : "bg-white/3"}`}>
                            {task.done
                              ? <CheckCircle2 size={15} className="text-emerald-400 mt-0.5 flex-shrink-0" />
                              : <Circle size={15} className="text-slate-500 mt-0.5 flex-shrink-0" />
                            }
                            <div
                              className={`text-xs [&_ul]:list-disc [&_ul]:pl-4 [&_p]:my-0 ${task.done ? "line-through text-slate-500" : "text-slate-300"}`}
                              dangerouslySetInnerHTML={{ __html: task.html }}
                            />
                          </div>
                        ))}
                        {objectives.length > 4 && (
                          <p className="text-[10px] text-slate-500 text-center py-1">+{objectives.length - 4} more</p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Lead stats snapshot */}
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-xs text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                        <Database size={12} /> Lead Performance
                      </h3>
                      <button onClick={() => setActiveTab("Leads")} className="text-[10px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1">
                        View all <ChevronRight size={10} />
                      </button>
                    </div>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { label: "Total", value: leadStats.total, color: "text-indigo-400" },
                        { label: "Hot", value: leadStats.hot, color: "text-red-400" },
                        { label: "Meetings", value: leadStats.meetings, color: "text-violet-400" },
                        { label: "Converted", value: leadStats.converted, color: "text-emerald-400" },
                      ].map(kpi => (
                        <div key={kpi.label} className="bg-white/5 rounded-lg p-2 text-center">
                          <p className="text-[10px] text-slate-500">{kpi.label}</p>
                          <p className={`text-base font-bold ${kpi.color}`}>{kpi.value}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Attendance Tab */}
              {activeTab === "Attendance" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {[
                      { label: "Status", value: statusConfig[attendance?.status]?.label || "No Data", color: statusConfig[attendance?.status]?.text || "text-slate-400" },
                      { label: "Time on Desk", value: formatTime(attendance?.elapsed_seconds || 0), color: "text-emerald-400" },
                      { label: "Punch In", value: attendance?.punch_in_time ? format(new Date(attendance.punch_in_time), "hh:mm aa") : "—", color: "text-indigo-400" },
                      { label: "Sessions", value: attendance?.sessions?.length || 0, color: "text-violet-400" },
                    ].map(card => (
                      <div key={card.label} className="bg-white/5 rounded-xl p-4">
                        <p className="text-xs text-slate-500 mb-2">{card.label}</p>
                        <p className={`text-lg font-bold ${card.color}`}>{card.value}</p>
                      </div>
                    ))}
                  </div>
                  {attendance?.sessions?.length > 0 && (
                    <div>
                      <p className="text-xs text-slate-500 uppercase tracking-wider mb-2">Session History</p>
                      <div className="space-y-1.5">
                        {attendance.sessions.map((s, i) => (
                          <div key={i} className="flex items-center gap-3 bg-white/3 rounded-lg px-3 py-2 text-xs">
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                              s.type === "work" ? "bg-emerald-500/20 text-emerald-400" : "bg-amber-500/20 text-amber-400"
                            }`}>{s.type || "work"}</span>
                            <span className="text-slate-400">
                              {s.start ? format(new Date(s.start), "hh:mm aa") : "—"} → {s.end ? format(new Date(s.end), "hh:mm aa") : "ongoing"}
                            </span>
                            {s.start && s.end && (
                              <span className="text-slate-600 ml-auto">
                                {formatHours(Math.floor((new Date(s.end) - new Date(s.start)) / 1000))}
                              </span>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Objectives Tab */}
              {activeTab === "Objectives" && (
                <div className="space-y-4">
                  {objectives.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="text-slate-400">Progress</span>
                        <span className={`font-semibold ${objectivePct >= 80 ? "text-emerald-400" : objectivePct >= 50 ? "text-amber-400" : "text-indigo-400"}`}>
                          {objectivesCompleted}/{objectives.length} ({objectivePct}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div className={`h-full rounded-full transition-all duration-500 ${objectivePct >= 80 ? "bg-emerald-500" : objectivePct >= 50 ? "bg-amber-500" : "bg-indigo-500"}`}
                          style={{ width: `${objectivePct}%` }} />
                      </div>
                    </div>
                  )}
                  {objectives.length === 0 ? (
                    <div className="py-8 text-center text-slate-500 text-sm">No objectives set for {format(new Date(selectedDate), "MMM d, yyyy")}</div>
                  ) : (
                    <div className="space-y-1.5">
                      {objectives.map(task => (
                        <div key={task.id} className={`flex items-start gap-3 p-3 rounded-xl ${task.done ? "opacity-50" : "bg-white/3"}`}>
                          {task.done ? <CheckCircle2 size={18} className="text-emerald-400 mt-0.5 flex-shrink-0" /> : <Circle size={18} className="text-slate-500 mt-0.5 flex-shrink-0" />}
                          <div className={`flex-1 text-sm [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_p]:my-0.5 [&_a]:text-indigo-400 [&_a]:underline ${task.done ? "line-through text-slate-500 [&_*]:line-through" : "text-slate-200"}`}
                            dangerouslySetInnerHTML={{ __html: task.html }} />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Weekly Goals Tab */}
              {activeTab === "Weekly Goals" && (
                <div className="space-y-4">
                  {weekGoalHtml && weekGoalHtml !== "<p></p>" ? (
                    <div className="bg-white/3 rounded-xl p-4">
                      <p className="text-[10px] text-slate-500 uppercase tracking-wider mb-2">Weekly Goal</p>
                      <div className="text-sm text-slate-300 [&_ul]:list-disc [&_ul]:pl-4 [&_ol]:list-decimal [&_ol]:pl-4 [&_p]:my-0.5 [&_a]:text-indigo-400 [&_a]:underline [&_strong]:font-semibold [&_strong]:text-white"
                        dangerouslySetInnerHTML={{ __html: weekGoalHtml }} />
                    </div>
                  ) : (
                    <div className="py-4 text-center text-slate-500 text-sm">No weekly goal set</div>
                  )}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <label className="text-xs text-slate-500">Daily completion</label>
                      <span className="text-xs text-violet-400 font-semibold">{completedDays}/5 days</span>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {weekDays.map(day => {
                        const dateStr = format(day, "yyyy-MM-dd");
                        const isToday = isSameDay(day, new Date());
                        const done = dayGoals[dateStr];
                        const isPast = day < new Date() && !isToday;
                        return (
                          <div key={dateStr} className={`flex flex-col items-center gap-1.5 p-2 rounded-xl border ${
                            done ? "bg-violet-500/20 border-violet-500/40 text-violet-300"
                              : isToday ? "border-indigo-500/50 bg-indigo-500/10 text-slate-300"
                              : isPast ? "border-white/5 bg-white/3 text-slate-600"
                              : "border-white/10 bg-white/5 text-slate-400"
                          }`}>
                            <span className="text-[10px] font-medium uppercase">{format(day, "EEE")}</span>
                            {done ? <CheckCircle2 size={16} className="text-violet-400" /> : <Circle size={16} className={isToday ? "text-indigo-400" : "text-slate-600"} />}
                            <span className="text-[10px]">{format(day, "d")}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                    <div className="h-full rounded-full bg-violet-500 transition-all duration-500" style={{ width: `${(completedDays / 5) * 100}%` }} />
                  </div>
                </div>
              )}

              {/* Leads Tab */}
              {activeTab === "Leads" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-4 gap-3">
                    {[
                      { label: "Total", value: leadStats.total, color: "text-indigo-400" },
                      { label: "Hot", value: leadStats.hot, color: "text-red-400" },
                      { label: "Meetings", value: leadStats.meetings, color: "text-violet-400" },
                      { label: "Converted", value: leadStats.converted, color: "text-emerald-400" },
                    ].map(kpi => (
                      <div key={kpi.label} className="bg-white/5 rounded-xl p-3 text-center">
                        <p className="text-[10px] text-slate-500">{kpi.label}</p>
                        <p className={`text-xl font-bold ${kpi.color}`}>{kpi.value}</p>
                      </div>
                    ))}
                  </div>

                  {selectedBdeLeads.length === 0 ? (
                    <div className="py-8 text-center text-slate-500 text-sm">No leads assigned to this BDE</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-white/10">
                            <th className="text-left px-3 py-2 text-[10px] text-slate-500 font-medium uppercase">Contact</th>
                            <th className="text-left px-3 py-2 text-[10px] text-slate-500 font-medium uppercase">Company</th>
                            <th className="text-left px-3 py-2 text-[10px] text-slate-500 font-medium uppercase">Status</th>
                            <th className="text-left px-3 py-2 text-[10px] text-slate-500 font-medium uppercase">Quality</th>
                            <th className="text-left px-3 py-2 text-[10px] text-slate-500 font-medium uppercase">Deal Value</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedBdeLeads.slice(0, 20).map(lead => (
                            <tr key={lead.id} className="border-b border-white/5 hover:bg-white/3 transition-colors">
                              <td className="px-3 py-2.5">
                                <p className="text-slate-200 text-xs font-medium">{lead.contactName || "—"}</p>
                                <p className="text-slate-500 text-[10px]">{lead.phone || ""}</p>
                              </td>
                              <td className="px-3 py-2.5 text-xs text-slate-400">{lead.companyName || "—"}</td>
                              <td className="px-3 py-2.5">
                                <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${
                                  lead.leadStatus === "Converted" ? "bg-emerald-500/20 text-emerald-400"
                                    : lead.leadStatus === "Meeting Scheduled" ? "bg-violet-500/20 text-violet-400"
                                    : lead.leadStatus === "Connected" ? "bg-cyan-500/20 text-cyan-400"
                                    : lead.leadStatus === "Contacted" ? "bg-amber-500/20 text-amber-400"
                                    : lead.leadStatus === "Dead" ? "bg-slate-500/20 text-slate-400"
                                    : "bg-indigo-500/20 text-indigo-400"
                                }`}>{lead.leadStatus}</span>
                              </td>
                              <td className="px-3 py-2.5">
                                <span className={`text-[10px] font-medium ${
                                  lead.leadQuality === "Hot" ? "text-red-400" : lead.leadQuality === "Warm" ? "text-amber-400" : "text-cyan-400"
                                }`}>
                                  {lead.leadQuality === "Hot" ? "🔥" : lead.leadQuality === "Warm" ? "🌤" : "🧊"} {lead.leadQuality}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 text-xs text-slate-400">
                                {lead.dealValue ? `₹${Number(lead.dealValue).toLocaleString()}` : "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      {selectedBdeLeads.length > 20 && (
                        <p className="text-center text-xs text-slate-500 py-3">
                          Showing 20 of {selectedBdeLeads.length} leads · <Link href="/leads" className="text-indigo-400 hover:underline">View all in Lead Database</Link>
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
