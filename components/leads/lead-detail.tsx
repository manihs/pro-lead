"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft, Phone, Mail, Building, Globe, MapPin,
  Clock, Star, MessageSquare, PhoneCall, Send, Users, Calendar, CalendarClock,
} from "lucide-react";
import LeadForm from "./lead-form";
import FollowUpManager from "@/components/followups/followup-manager";
import { cn, formatRelativeTime, getScoreColor } from "@/lib/utils";

type Lead = {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  website: string | null;
  address: string | null;
  score: number;
  source: { name: string } | null;
  status: { name: string; color: string } | null;
  label: { name: string; color: string } | null;
  assignedTo: { name: string | null; email: string } | null;
  createdBy: { name: string | null; email: string };
  products: { product: { name: string } }[];
  groups: { group: { id: string; name: string } }[];
  history: HistoryEntry[];
  interactions: Interaction[];
};

type HistoryEntry = {
  id: string;
  action: string;
  field: string | null;
  oldValue: string | null;
  newValue: string | null;
  note: string | null;
  createdAt: string;
  user: { name: string | null; email: string };
};

type Interaction = {
  id: string;
  type: string;
  note: string | null;
  createdAt: string;
};

const INTERACTION_TYPES = [
  { value: "NOTE", label: "Note", icon: MessageSquare },
  { value: "CALL", label: "Call", icon: PhoneCall },
  { value: "EMAIL", label: "Email", icon: Send },
  { value: "MEETING", label: "Meeting", icon: Calendar },
];

const INTERACTION_ICONS: Record<string, React.ElementType> = {
  NOTE: MessageSquare,
  CALL: PhoneCall,
  EMAIL: Send,
  MEETING: Calendar,
  STATUS_CHANGE: Star,
  FORM_SUBMISSION: Globe,
  FOLLOW_UP_SCHEDULED: CalendarClock,
  FOLLOW_UP_COMPLETED: CalendarClock,
};

const TABS = [
  { key: "info", label: "Edit Info" },
  { key: "followups", label: "Follow-ups" },
  { key: "history", label: "History" },
  { key: "interactions", label: "Log" },
];

export default function LeadDetail({ leadId }: { leadId: string }) {
  const [lead, setLead] = useState<Lead | null>(null);
  const [tab, setTab] = useState<"info" | "history" | "interactions" | "followups">("info");
  const [interactionType, setInteractionType] = useState("NOTE");
  const [interactionNote, setInteractionNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const fetchLead = async () => {
    const res = await fetch(`/api/leads/${leadId}`);
    if (res.ok) setLead(await res.json());
  };

  useEffect(() => { fetchLead(); }, [leadId]);

  async function logInteraction() {
    setSubmitting(true);
    await fetch(`/api/leads/${leadId}/interactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: interactionType, note: interactionNote }),
    });
    setInteractionNote("");
    await fetchLead();
    setSubmitting(false);
    setTab("history");
  }

  if (!lead) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-5xl">
      <Link href="/leads" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700">
        <ArrowLeft className="w-4 h-4" /> Back to Leads
      </Link>

      {/* Header card */}
      <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-gray-900">
              {lead.firstName} {lead.lastName}
            </h1>
            {lead.company && <p className="text-gray-500 text-sm mt-0.5">{lead.company}</p>}
            <div className="flex flex-wrap items-center gap-2 mt-3">
              {lead.status && (
                <span className="text-xs font-medium px-2.5 py-1 rounded-full text-white" style={{ backgroundColor: lead.status.color }}>
                  {lead.status.name}
                </span>
              )}
              {lead.label && (
                <span className="text-xs font-medium px-2.5 py-1 rounded-full" style={{ backgroundColor: lead.label.color + "20", color: lead.label.color }}>
                  {lead.label.name}
                </span>
              )}
              {lead.source && (
                <span className="text-xs text-gray-500 bg-gray-100 px-2.5 py-1 rounded-full">{lead.source.name}</span>
              )}
            </div>
          </div>
          <div className={cn("text-2xl font-bold px-3 py-2 rounded-xl shrink-0", getScoreColor(lead.score))}>
            {lead.score}
            <div className="text-xs font-normal text-center">score</div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 mt-4 pt-4 border-t border-gray-100">
          {lead.email && (
            <a href={`mailto:${lead.email}`} className="flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600 min-w-0">
              <Mail className="w-4 h-4 shrink-0" /> <span className="truncate">{lead.email}</span>
            </a>
          )}
          {lead.phone && (
            <a href={`tel:${lead.phone}`} className="flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600">
              <Phone className="w-4 h-4 shrink-0" /> {lead.phone}
            </a>
          )}
          {lead.website && (
            <a href={lead.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-sm text-gray-600 hover:text-blue-600">
              <Globe className="w-4 h-4 shrink-0" /> Website
            </a>
          )}
          {lead.address && (
            <span className="flex items-center gap-2 text-sm text-gray-600">
              <MapPin className="w-4 h-4 shrink-0" /> <span className="truncate">{lead.address}</span>
            </span>
          )}
        </div>

        {lead.products.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-3">
            {lead.products.map((lp) => (
              <span key={lp.product.name} className="text-xs bg-blue-50 text-blue-700 px-2.5 py-1 rounded-full">
                {lp.product.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Tabs — scrollable on mobile */}
      <div className="border-b border-gray-200 overflow-x-auto">
        <nav className="flex gap-1 min-w-max">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key as typeof tab)}
              className={cn(
                "py-2.5 px-4 text-sm font-medium border-b-2 -mb-px transition-colors whitespace-nowrap",
                tab === t.key
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              )}
            >
              {t.key === "history" ? `History (${lead.history.length})` : t.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Tab content */}
      {tab === "followups" && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6">
          <FollowUpManager leadId={leadId} />
        </div>
      )}

      {tab === "info" && (
        <LeadForm
          leadId={leadId}
          initialData={{
            firstName: lead.firstName,
            lastName: lead.lastName,
            email: lead.email ?? "",
            phone: lead.phone ?? "",
            company: lead.company ?? "",
            website: lead.website ?? "",
            address: lead.address ?? "",
            notes: "",
            sourceId: (lead.source as { id?: string })?.id ?? "",
            statusId: (lead.status as { id?: string })?.id ?? "",
            labelId: (lead.label as { id?: string })?.id ?? "",
            assignedToId: (lead.assignedTo as { id?: string })?.id ?? "",
            productIds: lead.products.map((lp) => (lp.product as { id?: string })?.id ?? ""),
          }}
          onSaved={fetchLead}
        />
      )}

      {tab === "history" && (
        <div className="space-y-1">
          {lead.history.length === 0 ? (
            <p className="text-gray-400 text-sm py-8 text-center">No history yet</p>
          ) : (
            lead.history.map((h) => {
              const Icon = INTERACTION_ICONS[h.action] ?? Clock;
              return (
                <div key={h.id} className="flex gap-3 bg-white rounded-lg border border-gray-100 p-3 sm:p-4">
                  <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-gray-500" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <span className="text-sm font-medium text-gray-800">
                        {h.user.name ?? h.user.email}
                        {h.action === "CREATED" && " created this lead"}
                        {h.action === "UPDATED" && h.field && ` updated ${h.field}`}
                        {h.action === "INTERACTION" && h.newValue && ` logged a ${h.newValue.toLowerCase()}`}
                      </span>
                      <span className="text-xs text-gray-400 shrink-0">{formatRelativeTime(h.createdAt)}</span>
                    </div>
                    {h.oldValue && h.newValue && h.action === "UPDATED" && (
                      <p className="text-xs text-gray-500 mt-0.5">
                        <span className="line-through">{h.oldValue}</span> → <span className="font-medium">{h.newValue}</span>
                      </p>
                    )}
                    {h.note && <p className="text-sm text-gray-600 mt-1">{h.note}</p>}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "interactions" && (
        <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6 space-y-4">
          <h3 className="font-semibold text-gray-900">Log an Interaction</h3>
          <div className="flex gap-2 flex-wrap">
            {INTERACTION_TYPES.map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setInteractionType(t.value)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-medium transition-colors",
                    interactionType === t.value
                      ? "bg-blue-600 text-white border-blue-600"
                      : "border-gray-300 text-gray-600 hover:border-blue-400"
                  )}
                >
                  <Icon className="w-4 h-4" /> {t.label}
                </button>
              );
            })}
          </div>
          <textarea
            rows={4}
            value={interactionNote}
            onChange={(e) => setInteractionNote(e.target.value)}
            placeholder="Add notes about this interaction…"
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={logInteraction}
            disabled={submitting}
            className="w-full sm:w-auto px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting ? "Saving…" : "Log Interaction"}
          </button>
        </div>
      )}
    </div>
  );
}
