"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Calendar, Clock, CheckCircle2, AlertCircle, RefreshCw,
  Phone, Mail, Building, ChevronRight, CalendarClock,
} from "lucide-react";
import { cn, formatDate } from "@/lib/utils";

type FollowUp = {
  id: string;
  scheduledAt: string;
  note: string | null;
  reminderMinutesBefore: number;
  isCompleted: boolean;
  lead: {
    id: string;
    firstName: string;
    lastName: string;
    company: string | null;
    phone: string | null;
    email: string | null;
    status: { name: string; color: string } | null;
    label: { name: string; color: string } | null;
  };
};

type Stats = {
  overdue: FollowUp[];
  today: FollowUp[];
  upcoming: FollowUp[];
};

function timeLabel(dateStr: string) {
  const d = new Date(dateStr);
  const now = new Date();
  const diffMs = d.getTime() - now.getTime();
  const diffMins = Math.round(diffMs / 60000);

  if (diffMins < 0) {
    const ago = Math.abs(diffMins);
    if (ago < 60) return `${ago}m overdue`;
    if (ago < 1440) return `${Math.floor(ago / 60)}h overdue`;
    return `${Math.floor(ago / 1440)}d overdue`;
  }
  if (diffMins < 60) return `in ${diffMins} min`;
  if (diffMins < 1440) return `in ${Math.floor(diffMins / 60)}h`;
  return `in ${Math.floor(diffMins / 1440)}d`;
}

function FollowUpCard({
  fu,
  urgent,
  onComplete,
}: {
  fu: FollowUp;
  urgent?: boolean;
  onComplete: (id: string) => void;
}) {
  return (
    <div
      className={cn(
        "bg-white rounded-xl border p-4 flex gap-4 items-start hover:shadow-sm transition-shadow",
        urgent ? "border-red-200 bg-red-50/30" : "border-gray-200"
      )}
    >
      <div
        className={cn(
          "w-10 h-10 rounded-xl flex items-center justify-center shrink-0",
          urgent ? "bg-red-100" : "bg-blue-100"
        )}
      >
        <CalendarClock className={cn("w-5 h-5", urgent ? "text-red-600" : "text-blue-600")} />
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <Link
              href={`/leads/${fu.lead.id}`}
              className="font-semibold text-gray-900 hover:text-blue-600 text-sm"
            >
              {fu.lead.firstName} {fu.lead.lastName}
            </Link>
            {fu.lead.company && (
              <span className="text-xs text-gray-400 ml-1.5 flex-inline items-center gap-1">
                <Building className="w-3 h-3 inline" /> {fu.lead.company}
              </span>
            )}
          </div>
          <span
            className={cn(
              "text-xs font-medium px-2 py-0.5 rounded-full shrink-0",
              urgent
                ? "bg-red-100 text-red-700"
                : "bg-blue-100 text-blue-700"
            )}
          >
            {timeLabel(fu.scheduledAt)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs text-gray-500">
          <span className="flex items-center gap-1">
            <Clock className="w-3 h-3" />
            {formatDate(fu.scheduledAt)}
          </span>
          {fu.lead.phone && (
            <a href={`tel:${fu.lead.phone}`} className="flex items-center gap-1 hover:text-blue-600">
              <Phone className="w-3 h-3" /> {fu.lead.phone}
            </a>
          )}
          {fu.lead.email && (
            <a href={`mailto:${fu.lead.email}`} className="flex items-center gap-1 hover:text-blue-600 min-w-0">
              <Mail className="w-3 h-3 shrink-0" /> <span className="truncate max-w-40">{fu.lead.email}</span>
            </a>
          )}
        </div>

        {fu.note && (
          <p className="text-xs text-gray-600 mt-1.5 bg-gray-50 rounded-lg px-2.5 py-1.5 border border-gray-100">
            {fu.note}
          </p>
        )}

        <div className="flex items-center gap-2 mt-2">
          {fu.lead.status && (
            <span
              className="text-xs px-2 py-0.5 rounded-full text-white font-medium"
              style={{ backgroundColor: fu.lead.status.color }}
            >
              {fu.lead.status.name}
            </span>
          )}
          {fu.lead.label && (
            <span
              className="text-xs px-2 py-0.5 rounded-full font-medium"
              style={{
                backgroundColor: fu.lead.label.color + "20",
                color: fu.lead.label.color,
              }}
            >
              {fu.lead.label.name}
            </span>
          )}
          <span className="text-xs text-gray-400">
            Reminder: {fu.reminderMinutesBefore === 0
              ? "at follow-up time"
              : fu.reminderMinutesBefore < 60
              ? `${fu.reminderMinutesBefore} min before`
              : fu.reminderMinutesBefore < 1440
              ? `${fu.reminderMinutesBefore / 60}h before`
              : `${fu.reminderMinutesBefore / 1440}d before`}
          </span>
        </div>
      </div>

      <button
        onClick={() => onComplete(fu.id)}
        title="Mark as done"
        className="shrink-0 text-gray-300 hover:text-green-500 transition-colors mt-0.5"
      >
        <CheckCircle2 className="w-5 h-5" />
      </button>
    </div>
  );
}

export default function FollowUpDashboard() {
  const [stats, setStats] = useState<Stats>({ overdue: [], today: [], upcoming: [] });
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState<string | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [overdue, today, upcoming] = await Promise.all([
        fetch("/api/followups?range=overdue").then((r) => (r.ok ? r.json() : null)),
        fetch("/api/followups?range=today").then((r) => (r.ok ? r.json() : null)),
        fetch("/api/followups?range=upcoming").then((r) => (r.ok ? r.json() : null)),
      ]);
      setStats({
        overdue: Array.isArray(overdue) ? overdue : [],
        today: Array.isArray(today) ? today : [],
        upcoming: Array.isArray(upcoming) ? upcoming : [],
      });
    } catch {
      // leave stats as empty arrays
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  async function markComplete(id: string) {
    setCompleting(id);
    await fetch(`/api/followups/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isCompleted: true }),
    });
    setCompleting(null);
    fetchAll();
  }

  const total = stats.overdue.length + stats.today.length + stats.upcoming.length;

  const Section = ({
    title, items, urgent, icon: Icon, emptyText, color,
  }: {
    title: string;
    items: FollowUp[];
    urgent?: boolean;
    icon: React.ElementType;
    emptyText: string;
    color: string;
  }) => (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <Icon className={cn("w-4 h-4", color)} />
        <h2 className="text-sm font-semibold text-gray-700">{title}</h2>
        {items.length > 0 && (
          <span className={cn("text-xs font-bold px-2 py-0.5 rounded-full", urgent ? "bg-red-100 text-red-700" : "bg-blue-100 text-blue-700")}>
            {items.length}
          </span>
        )}
      </div>
      {items.length === 0 ? (
        <div className="bg-white border border-dashed border-gray-200 rounded-xl py-6 text-center text-sm text-gray-400">
          {emptyText}
        </div>
      ) : (
        <div className="space-y-2">
          {items.map((fu) => (
            <FollowUpCard
              key={fu.id}
              fu={fu}
              urgent={urgent}
              onComplete={markComplete}
            />
          ))}
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-4 sm:space-y-6 max-w-4xl">
      {/* Header row */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-gray-900">Follow-up Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {loading ? "Loading…" : `${total} follow-up${total !== 1 ? "s" : ""} pending`}
          </p>
        </div>
        <button
          onClick={fetchAll}
          className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 shrink-0"
        >
          <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {[
          { label: "Overdue", count: stats.overdue.length, color: "text-red-600", bg: "bg-red-50", border: "border-red-200" },
          { label: "Due Today", count: stats.today.length, color: "text-orange-600", bg: "bg-orange-50", border: "border-orange-200" },
          { label: "Upcoming (7d)", count: stats.upcoming.length, color: "text-blue-600", bg: "bg-blue-50", border: "border-blue-200" },
        ].map((s) => (
          <div key={s.label} className={cn("rounded-xl border p-3 sm:p-4 flex items-center gap-2 sm:gap-3", s.bg, s.border)}>
            <div className="text-2xl sm:text-3xl font-bold">{s.count}</div>
            <div className={cn("text-xs sm:text-sm font-medium leading-tight", s.color)}>{s.label}</div>
          </div>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 animate-pulse h-20" />
          ))}
        </div>
      ) : (
        <div className="space-y-8">
          <Section
            title="Overdue"
            items={stats.overdue}
            urgent
            icon={AlertCircle}
            emptyText="No overdue follow-ups"
            color="text-red-500"
          />
          <Section
            title="Due Today"
            items={stats.today}
            icon={Calendar}
            emptyText="Nothing due today"
            color="text-orange-500"
          />
          <Section
            title="Upcoming (next 7 days)"
            items={stats.upcoming}
            icon={ChevronRight}
            emptyText="No follow-ups in the next 7 days"
            color="text-blue-500"
          />
        </div>
      )}
    </div>
  );
}
