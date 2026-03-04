"use client";
import { useState, useEffect } from "react";
import { Plus, X, Save } from "lucide-react";

const LEAD_STATUS = ["New", "Contacted", "Connected", "Meeting Scheduled", "Converted", "Dead"];
const LEAD_QUALITY = ["Hot", "Warm", "Cold"];
const REACHOUT_METHODS = ["Email", "Phone", "LinkedIn", "WhatsApp", "In-Person"];
const INDUSTRIES = ["Technology", "Finance", "SaaS", "Healthcare", "Retail", "Manufacturing", "Other"];
const COMPANY_SIZES = ["1-10", "10-50", "50-200", "200-500", "500+"];
const SOURCES = ["LinkedIn", "Referral", "Website Form", "Cold Outreach", "Event", "Other"];

const emptyLead = {
  id: "", leadFoundDate: "", companyName: "", contactName: "", email: "", phone: "",
  website: "", linkedin: "", twitter: "", industry: "", companySize: "", location: "",
  leadSource: "", leadQuality: "", qualityScore: "", reasonForShortlisting: "",
  painPoints: "", decisionMaker: "Yes", leadStatus: "New", reachoutTimeline: "",
  firstReachoutDate: "", reachoutMethod: "", leadResponse: "", responseDate: "",
  connectedDateTime: "", followUpCount: 0, nextFollowUpDate: "", meetingScheduled: "No",
  meetingDateTime: "", dealValue: "", conversionProbability: "", lastUpdated: "", notes: "",
};

const FieldGroup = ({ title, children }) => (
  <div>
    <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-3">{title}</h3>
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-5">{children}</div>
  </div>
);

const Field = ({ label, children }) => (
  <div>
    <label className="text-xs text-slate-400 mb-1 block">{label}</label>
    {children}
  </div>
);

const inputCls = "w-full bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-slate-100 placeholder-slate-600 focus:outline-none focus:border-indigo-500/50 transition-all";
const selectCls = `${inputCls} cursor-pointer`;

export default function LeadModal({ lead, onSave, onClose, nextId }) {
  const [form, setForm] = useState(lead || { ...emptyLead, id: nextId });

  useEffect(() => {
    setForm(lead || { ...emptyLead, id: nextId });
  }, [lead, nextId]);

  const set = (key, val) => setForm(f => ({ ...f, [key]: val }));

  const handleSave = () => {
    const updated = { ...form, lastUpdated: new Date().toLocaleDateString("en-GB") };
    onSave(updated);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-end" onClick={onClose}>
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />

      {/* Panel */}
      <div
        className="relative w-full max-w-2xl h-full bg-surface-800 border-l border-indigo-500/15 flex flex-col shadow-2xl animate-slide-up overflow-hidden"
        onClick={e => e.stopPropagation()}
        style={{ animation: "slideInRight 0.3s ease-out" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10 flex-shrink-0">
          <div>
            <h2 className="text-base font-semibold text-white">{lead ? "Edit Lead" : "Add New Lead"}</h2>
            <p className="text-xs text-slate-500">Lead #{form.id}</p>
          </div>
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-white/10 text-slate-400 hover:text-white transition-colors">
            <X size={18} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-auto px-6 py-5">
          <FieldGroup title="Contact Info">
            <Field label="Contact Name">
              <input className={inputCls} value={form.contactName} onChange={e => set("contactName", e.target.value)} placeholder="Full name" />
            </Field>
            <Field label="Company Name">
              <input className={inputCls} value={form.companyName} onChange={e => set("companyName", e.target.value)} placeholder="Company" />
            </Field>
            <Field label="Phone">
              <input className={inputCls} value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="+91 00000 00000" />
            </Field>
            <Field label="Email">
              <input className={inputCls} type="email" value={form.email} onChange={e => set("email", e.target.value)} placeholder="email@company.com" />
            </Field>
            <Field label="LinkedIn">
              <input className={inputCls} value={form.linkedin} onChange={e => set("linkedin", e.target.value)} placeholder="linkedin.com/in/..." />
            </Field>
            <Field label="Twitter / X">
              <input className={inputCls} value={form.twitter} onChange={e => set("twitter", e.target.value)} placeholder="@handle" />
            </Field>
            <Field label="Website">
              <input className={inputCls} value={form.website} onChange={e => set("website", e.target.value)} placeholder="https://..." />
            </Field>
            <Field label="Location">
              <input className={inputCls} value={form.location} onChange={e => set("location", e.target.value)} placeholder="City, Country" />
            </Field>
          </FieldGroup>

          <FieldGroup title="Company Details">
            <Field label="Industry">
              <select className={selectCls} value={form.industry} onChange={e => set("industry", e.target.value)}>
                <option value="">Select...</option>
                {INDUSTRIES.map(i => <option key={i}>{i}</option>)}
              </select>
            </Field>
            <Field label="Company Size">
              <select className={selectCls} value={form.companySize} onChange={e => set("companySize", e.target.value)}>
                <option value="">Select...</option>
                {COMPANY_SIZES.map(s => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Decision Maker">
              <select className={selectCls} value={form.decisionMaker} onChange={e => set("decisionMaker", e.target.value)}>
                <option>Yes</option><option>No</option>
              </select>
            </Field>
            <Field label="Lead Found Date">
              <input className={inputCls} type="date" value={form.leadFoundDate} onChange={e => set("leadFoundDate", e.target.value)} />
            </Field>
          </FieldGroup>

          <FieldGroup title="Lead Qualification">
            <Field label="Lead Source">
              <select className={selectCls} value={form.leadSource} onChange={e => set("leadSource", e.target.value)}>
                <option value="">Select...</option>
                {SOURCES.map(s => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <Field label="Lead Quality">
              <select className={selectCls} value={form.leadQuality} onChange={e => set("leadQuality", e.target.value)}>
                <option value="">Select...</option>
                {LEAD_QUALITY.map(q => <option key={q}>{q}</option>)}
              </select>
            </Field>
            <Field label="Quality Score (1-10)">
              <input className={inputCls} type="number" min="1" max="10" value={form.qualityScore} onChange={e => set("qualityScore", e.target.value)} placeholder="1-10" />
            </Field>
            <Field label="Lead Status">
              <select className={selectCls} value={form.leadStatus} onChange={e => set("leadStatus", e.target.value)}>
                {LEAD_STATUS.map(s => <option key={s}>{s}</option>)}
              </select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Reason for Shortlisting">
                <textarea className={inputCls} rows={2} value={form.reasonForShortlisting} onChange={e => set("reasonForShortlisting", e.target.value)} placeholder="Why this lead?" />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Pain Points Identified">
                <textarea className={inputCls} rows={2} value={form.painPoints} onChange={e => set("painPoints", e.target.value)} placeholder="Key challenges they face..." />
              </Field>
            </div>
          </FieldGroup>

          <FieldGroup title="Outreach & Follow-up">
            <Field label="Reachout Timeline">
              <input className={inputCls} value={form.reachoutTimeline} onChange={e => set("reachoutTimeline", e.target.value)} placeholder="e.g. Within 2 days" />
            </Field>
            <Field label="First Reachout Date">
              <input className={inputCls} type="date" value={form.firstReachoutDate} onChange={e => set("firstReachoutDate", e.target.value)} />
            </Field>
            <Field label="Reachout Method">
              <select className={selectCls} value={form.reachoutMethod} onChange={e => set("reachoutMethod", e.target.value)}>
                <option value="">Select...</option>
                {REACHOUT_METHODS.map(m => <option key={m}>{m}</option>)}
              </select>
            </Field>
            <Field label="Lead Response">
              <input className={inputCls} value={form.leadResponse} onChange={e => set("leadResponse", e.target.value)} placeholder="What did they say?" />
            </Field>
            <Field label="Response Date">
              <input className={inputCls} type="date" value={form.responseDate} onChange={e => set("responseDate", e.target.value)} />
            </Field>
            <Field label="Connected Date & Time">
              <input className={inputCls} type="datetime-local" value={form.connectedDateTime} onChange={e => set("connectedDateTime", e.target.value)} />
            </Field>
            <Field label="Follow-up Count">
              <input className={inputCls} type="number" min="0" value={form.followUpCount} onChange={e => set("followUpCount", e.target.value)} />
            </Field>
            <Field label="Next Follow-up Date">
              <input className={inputCls} type="date" value={form.nextFollowUpDate} onChange={e => set("nextFollowUpDate", e.target.value)} />
            </Field>
          </FieldGroup>

          <FieldGroup title="Meeting & Deal">
            <Field label="Meeting Scheduled">
              <select className={selectCls} value={form.meetingScheduled} onChange={e => set("meetingScheduled", e.target.value)}>
                <option>No</option><option>Yes</option>
              </select>
            </Field>
            <Field label="Meeting Date & Time">
              <input className={inputCls} type="datetime-local" value={form.meetingDateTime} onChange={e => set("meetingDateTime", e.target.value)} />
            </Field>
            <Field label="Deal Value (Est.) ₹">
              <input className={inputCls} type="number" value={form.dealValue} onChange={e => set("dealValue", e.target.value)} placeholder="50000" />
            </Field>
            <Field label="Conversion Probability %">
              <input className={inputCls} type="number" min="0" max="100" value={form.conversionProbability} onChange={e => set("conversionProbability", e.target.value)} placeholder="75" />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Notes">
                <textarea className={inputCls} rows={3} value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="Any additional notes..." />
              </Field>
            </div>
          </FieldGroup>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/10 flex-shrink-0">
          <button onClick={onClose} className="px-4 py-2 text-sm text-slate-400 hover:text-slate-200 transition-colors">
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-5 py-2 text-sm font-medium gradient-brand rounded-xl text-white hover:opacity-90 transition-opacity"
          >
            <Save size={14} /> Save Lead
          </button>
        </div>
      </div>

      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
