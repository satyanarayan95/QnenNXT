"use client";
import { useState, useEffect, useMemo, useCallback } from "react";
import { Plus, Search, Download, Filter, Upload } from "lucide-react";
import LeadTable from "@/components/leads/LeadTable";
import LeadModal from "@/components/leads/LeadModal";
import MassEntryModal from "@/components/leads/MassEntryModal";
import { useSession } from "next-auth/react";
import { logActivity, ACTION_TYPES } from "@/lib/activityLogger";
import { detectDuplicates } from "@/lib/duplicateDetector";

const STATUSES = ["All", "New", "Contacted", "Connected", "Meeting Scheduled", "Converted", "Dead"];
const QUALITIES = ["All", "Hot", "Warm", "Cold"];

export default function LeadsPage() {
  const { data: session } = useSession();
  const isAdmin = session?.user?.role === "admin";
  const [leads, setLeads] = useState([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [qualityFilter, setQualityFilter] = useState("All");
  const [massEntryOpen, setMassEntryOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Fetch leads from API
  const fetchLeads = useCallback(async () => {
    try {
      const res = await fetch("/api/leads");
      if (res.ok) {
        const data = await res.json();
        setLeads(data);
      }
    } catch (err) {
      console.error("Failed to fetch leads:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const filteredLeads = useMemo(() => {
    let list = leads;
    if (search) {
      const q = search.toLowerCase();
      list = list.filter(l =>
        [l.contactName, l.companyName, l.email, l.phone, l.notes].some(v => v?.toLowerCase().includes(q))
      );
    }
    if (statusFilter !== "All") list = list.filter(l => l.leadStatus === statusFilter);
    if (qualityFilter !== "All") list = list.filter(l => l.leadQuality === qualityFilter);
    return list;
  }, [leads, search, statusFilter, qualityFilter]);

  const userInfo = useMemo(() => ({
    userEmail: session?.user?.email || "unknown",
    userName: session?.user?.name || "Unknown",
    role: session?.user?.role || "bde",
  }), [session]);

  const handleSave = useCallback(async (lead) => {
    const isEdit = !!lead.dbId;

    // Duplicate detection (only for new leads)
    if (!isEdit) {
      const { isDuplicate, matches, highestConfidence } = detectDuplicates(lead, leads);
      if (isDuplicate) {
        logActivity({
          ...userInfo,
          action: ACTION_TYPES.LEAD_DUPLICATE_ATTEMPT,
          flag: "warning",
          details: {
            leadName: lead.contactName,
            phone: lead.phone,
            confidence: highestConfidence,
            matchedWith: matches[0]?.existingLead?.contactName || "unknown",
            reasons: matches[0]?.reasons || [],
          },
        });
        const msg = `⚠️ Possible duplicate detected!\n\nMatch: ${matches[0]?.existingLead?.contactName} (${matches[0]?.existingLead?.phone})\nConfidence: ${highestConfidence}%\nReasons: ${matches[0]?.reasons?.join(", ")}\n\nAdd anyway?`;
        if (!confirm(msg)) return;
      }
    }

    try {
      const method = isEdit ? "PUT" : "POST";
      const res = await fetch("/api/leads", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(lead),
      });

      if (res.ok) {
        logActivity({
          ...userInfo,
          action: isEdit ? ACTION_TYPES.LEAD_EDIT : ACTION_TYPES.LEAD_ADD,
          details: { leadName: lead.contactName, phone: lead.phone },
        });
        await fetchLeads();
      }
    } catch (err) {
      console.error("Save lead error:", err);
    }
  }, [leads, session, userInfo, fetchLeads]);

  const handleDelete = useCallback(async (lead) => {
    if (!confirm("Delete this lead?")) return;
    try {
      const res = await fetch(`/api/leads?id=${lead.dbId}`, { method: "DELETE" });
      if (res.ok) {
        logActivity({
          ...userInfo,
          action: ACTION_TYPES.LEAD_DELETE,
          flag: "alert",
          details: { leadName: lead.contactName, phone: lead.phone },
        });
        await fetchLeads();
      }
    } catch (err) {
      console.error("Delete lead error:", err);
    }
  }, [userInfo, fetchLeads]);

  const handleMassImport = useCallback(async (newLeads) => {
    // Check for duplicates
    let duplicateCount = 0;
    for (const newLead of newLeads) {
      const { isDuplicate, matches, highestConfidence } = detectDuplicates(newLead, leads);
      if (isDuplicate) {
        duplicateCount++;
        logActivity({
          ...userInfo,
          action: ACTION_TYPES.LEAD_DUPLICATE_ATTEMPT,
          flag: "warning",
          details: {
            leadName: newLead.contactName,
            phone: newLead.phone,
            confidence: highestConfidence,
            matchedWith: matches[0]?.existingLead?.contactName,
            message: "Via mass import",
          },
        });
      }
    }

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leads: newLeads }),
      });

      if (res.ok) {
        logActivity({
          ...userInfo,
          action: ACTION_TYPES.LEAD_MASS_IMPORT,
          details: { count: newLeads.length, duplicatesDetected: duplicateCount },
        });
        await fetchLeads();
      }
    } catch (err) {
      console.error("Mass import error:", err);
    }
  }, [leads, userInfo, fetchLeads]);

  const handleEdit = useCallback((lead) => {
    setEditingLead(lead);
    setModalOpen(true);
  }, []);

  const exportCSV = () => {
    logActivity({
      ...userInfo,
      action: ACTION_TYPES.LEAD_EXPORT,
      flag: "alert",
      details: { count: filteredLeads.length, message: `Exported ${filteredLeads.length} leads as CSV` },
    });
    const headers = Object.keys(filteredLeads[0] || {}).join(",");
    const rows = filteredLeads.map(l => Object.values(l).map(v => `"${v ?? ""}"`).join(","));
    const csv = [headers, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `leads_${new Date().toLocaleDateString("en-GB").replace(/\//g, "-")}.csv`;
    a.click();
  };

  // KPI counts
  const kpiData = useMemo(() => ({
    total: filteredLeads.length,
    hot: filteredLeads.filter(l => l.leadQuality === "Hot").length,
    meetings: filteredLeads.filter(l => l.meetingScheduled === "Yes").length,
    converted: filteredLeads.filter(l => l.leadStatus === "Converted").length,
  }), [filteredLeads]);

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-xl font-bold text-white">Lead Database</h1>
          <p className="text-slate-400 text-sm mt-0.5">{filteredLeads.length} leads {statusFilter !== "All" ? `· ${statusFilter}` : ""}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={exportCSV} className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-slate-300 border border-white/10 hover:bg-white/5 transition-colors">
            <Download size={15} /> Export CSV
          </button>
          <button
            onClick={() => setMassEntryOpen(true)}
            className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm text-slate-300 border border-white/10 hover:bg-white/5 transition-colors"
          >
            <Upload size={15} /> Mass Entry
          </button>
          <button
            onClick={() => { setEditingLead(null); setModalOpen(true); }}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium gradient-brand text-white hover:opacity-90 transition-opacity"
          >
            <Plus size={16} /> Add Lead
          </button>
        </div>
      </div>

      {/* KPI mini row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total", value: kpiData.total, color: "text-slate-200" },
          { label: "Hot Leads", value: kpiData.hot, color: "text-red-400" },
          { label: "Meetings", value: kpiData.meetings, color: "text-violet-400" },
          { label: "Converted", value: kpiData.converted, color: "text-emerald-400" },
        ].map(kpi => (
          <div key={kpi.label} className="glass rounded-xl px-4 py-3">
            <p className="text-xs text-slate-500 mb-1">{kpi.label}</p>
            <p className={`text-xl font-bold ${kpi.color}`}>{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-48">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search name, company, phone..."
            className="w-full pl-9 pr-4 py-2 bg-white/5 border border-white/10 rounded-xl text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-indigo-500/50 transition-all"
          />
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <Filter size={13} className="text-slate-500" />
          {STATUSES.map(s => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                statusFilter === s
                  ? "gradient-brand text-white"
                  : "bg-white/5 text-slate-400 hover:text-slate-200 border border-white/10"
              }`}
            >
              {s}
            </button>
          ))}
          {QUALITIES.map(q => (
            <button
              key={q}
              onClick={() => setQualityFilter(q)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                qualityFilter === q && q !== "All"
                  ? "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                  : qualityFilter === q
                  ? "gradient-brand text-white"
                  : "bg-white/5 text-slate-400 hover:text-slate-200 border border-white/10"
              }`}
            >
              {q === "Hot" ? "🔥" : q === "Warm" ? "🌤" : q === "Cold" ? "🧊" : ""} {q}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="glass rounded-2xl h-[400px] flex items-center justify-center">
          <div className="w-8 h-8 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <LeadTable leads={filteredLeads} onEdit={handleEdit} onDelete={handleDelete} />
      )}

      {/* Modal */}
      {modalOpen && (
        <LeadModal
          lead={editingLead}
          nextId={String(leads.length + 1).padStart(3, "0")}
          onSave={handleSave}
          onClose={() => { setModalOpen(false); setEditingLead(null); }}
        />
      )}

      {/* Mass Entry Modal */}
      {massEntryOpen && (
        <MassEntryModal
          nextIdStart={String(leads.length + 1).padStart(3, "0")}
          onImport={handleMassImport}
          onClose={() => setMassEntryOpen(false)}
        />
      )}
    </div>
  );
}
