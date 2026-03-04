"use client";
import { useState } from "react";
import { X, Upload, AlertCircle, CheckCircle } from "lucide-react";

const FIELDS = [
  "contactName", "companyName", "phone", "email", "leadQuality", "leadStatus",
  "industry", "location", "leadSource", "decisionMaker", "notes",
];

const FIELD_LABELS = {
  contactName: "Contact Name",
  companyName: "Company",
  phone: "Phone",
  email: "Email",
  leadQuality: "Quality",
  leadStatus: "Status",
  industry: "Industry",
  location: "Location",
  leadSource: "Source",
  decisionMaker: "DM?",
  notes: "Notes",
};

const emptyRow = () =>
  FIELDS.reduce((acc, f) => ({ ...acc, [f]: "" }), {});

export default function MassEntryModal({ onImport, onClose, nextIdStart }) {
  const [mode, setMode] = useState("form"); // form | paste
  const [rows, setRows] = useState([emptyRow(), emptyRow(), emptyRow(), emptyRow(), emptyRow()]);
  const [pasteText, setPasteText] = useState("");
  const [result, setResult] = useState(null);

  const updateCell = (rowIdx, field, value) => {
    setRows(prev => prev.map((r, i) => i === rowIdx ? { ...r, [field]: value } : r));
  };

  const addRows = (count = 5) => {
    setRows(prev => [...prev, ...Array.from({ length: count }, () => emptyRow())]);
  };

  const removeRow = (idx) => {
    setRows(prev => prev.filter((_, i) => i !== idx));
  };

  const parsePaste = () => {
    const lines = pasteText.trim().split("\n").filter(l => l.trim());
    if (lines.length === 0) return;

    // Try tab-separated first, fall back to comma
    const delimiter = lines[0].includes("\t") ? "\t" : ",";

    // Check if first line is a header row
    const firstLineLower = lines[0].toLowerCase();
    const hasHeader = FIELDS.some(f => firstLineLower.includes(FIELD_LABELS[f].toLowerCase()));
    const dataLines = hasHeader ? lines.slice(1) : lines;

    const parsed = dataLines.map(line => {
      const parts = line.split(delimiter).map(p => p.trim().replace(/^["']|["']$/g, ""));
      const row = emptyRow();
      FIELDS.forEach((f, i) => {
        if (parts[i] !== undefined) row[f] = parts[i];
      });
      return row;
    });

    setRows(parsed.length > 0 ? parsed : [emptyRow()]);
    setMode("form");
  };

  const handleImport = () => {
    const validRows = rows.filter(r =>
      r.contactName.trim() || r.phone.trim() || r.email.trim() || r.companyName.trim()
    );

    if (validRows.length === 0) {
      setResult({ type: "error", message: "No valid rows found. Each row needs at least a name, phone, email, or company." });
      return;
    }

    const today = new Date().toISOString().slice(0, 10);
    const leads = validRows.map((row, i) => ({
      id: String(parseInt(nextIdStart, 10) + i).padStart(3, "0"),
      leadFoundDate: today,
      companyName: row.companyName || "",
      contactName: row.contactName || "",
      email: row.email || "",
      phone: row.phone || "",
      website: "",
      linkedin: "",
      twitter: "",
      industry: row.industry || "",
      companySize: "",
      location: row.location || "",
      leadSource: row.leadSource || "",
      leadQuality: row.leadQuality || "",
      qualityScore: null,
      reasonForShortlisting: "",
      painPoints: "",
      decisionMaker: row.decisionMaker || "Yes",
      leadStatus: row.leadStatus || "New",
      reachoutTimeline: "",
      firstReachoutDate: "",
      reachoutMethod: "",
      leadResponse: "",
      responseDate: "",
      connectedDateTime: "",
      followUpCount: 0,
      nextFollowUpDate: "",
      meetingScheduled: "No",
      meetingDateTime: "",
      dealValue: null,
      conversionProbability: null,
      lastUpdated: today,
      notes: row.notes || "",
      ownerId: "bde",
    }));

    onImport(leads);
    setResult({ type: "success", message: `${leads.length} leads imported successfully!` });
    setTimeout(() => onClose(), 1200);
  };

  const inputCls = "w-full bg-white/5 border border-white/10 rounded-lg px-2 py-1.5 text-xs text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 transition-all";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center" onClick={onClose}>
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      <div
        className="relative w-full max-w-5xl max-h-[85vh] bg-surface-800 border border-indigo-500/15 rounded-2xl flex flex-col shadow-2xl animate-fade-in"
        onClick={e => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 flex-shrink-0">
          <div>
            <h2 className="text-base font-semibold text-white">Mass Lead Entry</h2>
            <p className="text-xs text-slate-500 mt-0.5">Add multiple leads at once — type directly or paste from a spreadsheet</p>
          </div>
          <div className="flex items-center gap-3">
            {/* Mode toggle */}
            <div className="flex items-center bg-white/5 rounded-lg border border-white/10 p-0.5">
              <button
                onClick={() => setMode("form")}
                className={`px-3 py-1 text-xs rounded-md transition-all ${mode === "form" ? "gradient-brand text-white" : "text-slate-400 hover:text-slate-200"}`}
              >
                Grid Entry
              </button>
              <button
                onClick={() => setMode("paste")}
                className={`px-3 py-1 text-xs rounded-md transition-all ${mode === "paste" ? "gradient-brand text-white" : "text-slate-400 hover:text-slate-200"}`}
              >
                Paste CSV
              </button>
            </div>
            <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors">
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Result toast */}
        {result && (
          <div className={`mx-6 mt-3 flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm ${
            result.type === "error" ? "bg-red-500/15 text-red-300 border border-red-500/30" : "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
          }`}>
            {result.type === "error" ? <AlertCircle size={15} /> : <CheckCircle size={15} />}
            {result.message}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-auto px-6 py-4">
          {mode === "form" ? (
            <div className="overflow-auto">
              <table className="min-w-max w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="px-2 py-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500 w-8">#</th>
                    {FIELDS.map(f => (
                      <th key={f} className="px-2 py-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500 whitespace-nowrap">
                        {FIELD_LABELS[f]}
                      </th>
                    ))}
                    <th className="px-2 py-2 w-10" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, idx) => (
                    <tr key={idx} className="border-b border-white/5 hover:bg-white/3">
                      <td className="px-2 py-1 text-xs text-slate-500">{idx + 1}</td>
                      {FIELDS.map(f => (
                        <td key={f} className="px-1 py-1">
                          {f === "leadQuality" ? (
                            <select
                              className={inputCls + " cursor-pointer"}
                              value={row[f]}
                              onChange={e => updateCell(idx, f, e.target.value)}
                            >
                              <option value="">-</option>
                              <option>Hot</option><option>Warm</option><option>Cold</option>
                            </select>
                          ) : f === "leadStatus" ? (
                            <select
                              className={inputCls + " cursor-pointer"}
                              value={row[f]}
                              onChange={e => updateCell(idx, f, e.target.value)}
                            >
                              <option value="">-</option>
                              <option>New</option><option>Contacted</option><option>Connected</option><option>Dead</option>
                            </select>
                          ) : (
                            <input
                              className={inputCls}
                              value={row[f]}
                              onChange={e => updateCell(idx, f, e.target.value)}
                              placeholder={FIELD_LABELS[f]}
                            />
                          )}
                        </td>
                      ))}
                      <td className="px-1 py-1">
                        <button onClick={() => removeRow(idx)} className="p-1 text-slate-600 hover:text-red-400 transition-colors">
                          <X size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <button
                onClick={() => addRows(5)}
                className="mt-3 text-xs text-indigo-400 hover:text-indigo-300 transition-colors"
              >
                + Add 5 more rows
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-400">
                Paste tab-separated or comma-separated data below. Expected column order:<br />
                <span className="text-slate-500 font-mono text-[10px]">{FIELDS.map(f => FIELD_LABELS[f]).join(" | ")}</span>
              </p>
              <textarea
                value={pasteText}
                onChange={e => setPasteText(e.target.value)}
                placeholder={`John Smith, Acme Corp, 9876543210, john@acme.com, Hot, New, Technology, Mumbai, LinkedIn, Yes, Interested lead\nJane Doe, Beta Inc, 9988776655, jane@beta.com, Warm, Contacted, Finance, Delhi, Referral, No, Follow up needed`}
                rows={12}
                className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-xs text-slate-200 font-mono placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 resize-none"
              />
              <button
                onClick={parsePaste}
                className="flex items-center gap-2 px-4 py-2 text-xs font-medium bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-lg hover:bg-indigo-500/30 transition-all"
              >
                Parse & Preview in Grid →
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-white/10 flex-shrink-0">
          <p className="text-xs text-slate-500">
            {rows.filter(r => r.contactName || r.phone || r.email || r.companyName).length} rows with data
          </p>
          <div className="flex items-center gap-3">
            <button onClick={onClose} className="px-4 py-2 text-sm text-slate-400 hover:text-slate-200 transition-colors">
              Cancel
            </button>
            <button
              onClick={handleImport}
              className="flex items-center gap-2 px-5 py-2 text-sm font-medium gradient-brand rounded-xl text-white hover:opacity-90 transition-opacity"
            >
              <Upload size={14} /> Import {rows.filter(r => r.contactName || r.phone || r.email || r.companyName).length} Leads
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
