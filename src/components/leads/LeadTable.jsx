"use client";
import { useMemo } from "react";
import { ExternalLink, Pencil, Trash2 } from "lucide-react";

const STATUS_STYLES = {
  "New": "bg-blue-500/20 text-blue-300 border-blue-500/30",
  "Contacted": "bg-amber-500/20 text-amber-300 border-amber-500/30",
  "Connected": "bg-emerald-500/20 text-emerald-300 border-emerald-500/30",
  "Meeting Scheduled": "bg-violet-500/20 text-violet-300 border-violet-500/30",
  "Converted": "bg-green-500/20 text-green-300 border-green-500/30",
  "Dead": "bg-slate-500/20 text-slate-400 border-slate-600/30",
};

const QUALITY_STYLES = {
  "Hot": { cls: "bg-red-500/20 text-red-300", label: "🔥 Hot" },
  "Warm": { cls: "bg-amber-500/20 text-amber-300", label: "🌤 Warm" },
  "Cold": { cls: "bg-sky-500/20 text-sky-300", label: "🧊 Cold" },
  "": { cls: "bg-white/5 text-slate-500", label: "—" },
};

const COLS = [
  { key: "id", label: "#", width: "w-12" },
  { key: "contactName", label: "Contact", width: "w-36" },
  { key: "companyName", label: "Company", width: "w-32" },
  { key: "phone", label: "Phone", width: "w-32" },
  { key: "email", label: "Email", width: "w-40" },
  { key: "leadQuality", label: "Quality", width: "w-24" },
  { key: "qualityScore", label: "Score", width: "w-16" },
  { key: "leadStatus", label: "Status", width: "w-36" },
  { key: "industry", label: "Industry", width: "w-28" },
  { key: "companySize", label: "Size", width: "w-20" },
  { key: "location", label: "Location", width: "w-36" },
  { key: "leadSource", label: "Source", width: "w-28" },
  { key: "decisionMaker", label: "DM?", width: "w-14" },
  { key: "leadFoundDate", label: "Found Date", width: "w-28" },
  { key: "reachoutTimeline", label: "Timeline", width: "w-28" },
  { key: "firstReachoutDate", label: "1st Reach", width: "w-24" },
  { key: "reachoutMethod", label: "Method", width: "w-24" },
  { key: "leadResponse", label: "Response", width: "w-40" },
  { key: "responseDate", label: "Resp. Date", width: "w-24" },
  { key: "connectedDateTime", label: "Connected", width: "w-36" },
  { key: "followUpCount", label: "FU#", width: "w-14" },
  { key: "nextFollowUpDate", label: "Next F/U", width: "w-24" },
  { key: "meetingScheduled", label: "Meeting?", width: "w-20" },
  { key: "meetingDateTime", label: "Mtg Time", width: "w-36" },
  { key: "dealValue", label: "Deal ₹", width: "w-24" },
  { key: "conversionProbability", label: "Conv%", width: "w-16" },
  { key: "reasonForShortlisting", label: "Shortlist Reason", width: "w-52" },
  { key: "painPoints", label: "Pain Points", width: "w-48" },
  { key: "linkedin", label: "LinkedIn", width: "w-40" },
  { key: "twitter", label: "Twitter", width: "w-28" },
  { key: "website", label: "Website", width: "w-36" },
  { key: "lastUpdated", label: "Last Updated", width: "w-28" },
  { key: "notes", label: "Notes", width: "w-52" },
];

const Cell = ({ value, col, onEdit }) => {
  if (col.key === "leadStatus") {
    return (
      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium border ${STATUS_STYLES[value] || STATUS_STYLES["New"]}`}>
        {value || "New"}
      </span>
    );
  }
  if (col.key === "leadQuality") {
    const q = QUALITY_STYLES[value] || QUALITY_STYLES[""];
    return <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium ${q.cls}`}>{q.label}</span>;
  }
  if (col.key === "qualityScore" && value) {
    const score = Number(value);
    const color = score >= 8 ? "text-emerald-400" : score >= 5 ? "text-amber-400" : "text-slate-400";
    return <span className={`font-semibold text-xs ${color}`}>{score}/10</span>;
  }
  if (col.key === "dealValue" && value) {
    return <span className="text-xs font-medium text-emerald-400">₹{Number(value).toLocaleString("en-IN")}</span>;
  }
  if (col.key === "conversionProbability" && value) {
    const pct = Number(value);
    const color = pct >= 70 ? "text-emerald-400" : pct >= 40 ? "text-amber-400" : "text-slate-400";
    return <span className={`text-xs font-medium ${color}`}>{pct}%</span>;
  }
  if ((col.key === "linkedin" || col.key === "website") && value) {
    return (
      <a href={`https://${value.replace(/^https?:\/\//, "")}`} target="_blank" rel="noreferrer"
        className="text-indigo-400 hover:text-indigo-300 text-xs flex items-center gap-1 underline underline-offset-2" onClick={e => e.stopPropagation()}>
        <ExternalLink size={10} />{value.replace(/^https?:\/\//, "").slice(0, 20)}
      </a>
    );
  }
  if (col.key === "decisionMaker" || col.key === "meetingScheduled") {
    return <span className={value === "Yes" ? "text-emerald-400 text-xs" : "text-slate-500 text-xs"}>{value || "—"}</span>;
  }
  return <span className="text-xs text-slate-300 truncate">{value || <span className="text-slate-700">—</span>}</span>;
};

export default function LeadTable({ leads, onEdit, onDelete }) {
  return (
    <div className="w-full overflow-auto rounded-xl border border-white/10">
      <table className="min-w-max w-full border-collapse text-left">
        <thead>
          <tr className="bg-surface-700 border-b border-white/10 sticky top-0 z-10">
            {COLS.map(col => (
              <th key={col.key} className={`${col.width} px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 whitespace-nowrap border-r border-white/5 last:border-r-0`}>
                {col.label}
              </th>
            ))}
            <th className="w-20 px-3 py-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400 sticky right-0 bg-surface-700">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {leads.length === 0 && (
            <tr>
              <td colSpan={COLS.length + 1} className="text-center py-16 text-slate-600 text-sm">
                No leads found. Add your first lead!
              </td>
            </tr>
          )}
          {leads.map((lead, idx) => (
            <tr
              key={lead.id}
              onClick={() => onEdit(lead)}
              className={`border-b border-white/5 cursor-pointer transition-colors hover:bg-indigo-500/5 group ${
                idx % 2 === 0 ? "bg-surface-800/50" : "bg-surface-900/50"
              }`}
            >
              {COLS.map(col => (
                <td key={col.key} className={`${col.width} px-3 py-2 border-r border-white/5 last:border-r-0 max-w-[200px] overflow-hidden`}>
                  <Cell value={lead[col.key]} col={col} />
                </td>
              ))}
              <td className="px-3 py-2 sticky right-0 bg-surface-800 group-hover:bg-surface-700 transition-colors">
                <div className="flex items-center gap-1">
                  <button onClick={e => { e.stopPropagation(); onEdit(lead); }}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-400 hover:bg-indigo-500/10 transition-colors">
                    <Pencil size={12} />
                  </button>
                  <button onClick={e => { e.stopPropagation(); onDelete(lead); }}
                    className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-500/10 transition-colors">
                    <Trash2 size={12} />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
