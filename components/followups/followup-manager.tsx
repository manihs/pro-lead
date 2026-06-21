"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, CheckCircle2, Clock, Bell, CalendarClock, Pencil, X, Check } from "lucide-react";
import { cn, formatDate } from "@/lib/utils";

const REMINDER_OPTIONS = [
  { value: 0, label: "At follow-up time" },
  { value: 15, label: "15 minutes before" },
  { value: 30, label: "30 minutes before" },
  { value: 60, label: "1 hour before" },
  { value: 120, label: "2 hours before" },
  { value: 360, label: "6 hours before" },
  { value: 1440, label: "1 day before" },
  { value: 2880, label: "2 days before" },
];

type FollowUp = {
  id: string;
  scheduledAt: string;
  note: string | null;
  reminderMinutesBefore: number;
  isCompleted: boolean;
  completedAt: string | null;
  createdBy: { name: string | null; email: string };
};

type Props = { leadId: string };

function toLocalDatetimeInput(dateStr?: string) {
  const d = dateStr ? new Date(dateStr) : new Date();
  d.setMinutes(d.getMinutes() + 60 - (d.getMinutes() % 60)); // round up to next hour
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function FollowUpManager({ leadId }: Props) {
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    scheduledAt: toLocalDatetimeInput(),
    note: "",
    reminderMinutesBefore: 60,
  });

  const fetchFollowUps = async () => {
    try {
      const res = await fetch(`/api/followups?leadId=${leadId}&range=all`);
      const data = res.ok ? await res.json() : null;
      setFollowUps(Array.isArray(data) ? data : []);
    } catch {
      setFollowUps([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchFollowUps(); }, [leadId]);

  function startCreate() {
    setForm({ scheduledAt: toLocalDatetimeInput(), note: "", reminderMinutesBefore: 60 });
    setEditId(null);
    setShowForm(true);
  }

  function startEdit(fu: FollowUp) {
    setForm({
      scheduledAt: toLocalDatetimeInput(fu.scheduledAt),
      note: fu.note ?? "",
      reminderMinutesBefore: fu.reminderMinutesBefore,
    });
    setEditId(fu.id);
    setShowForm(true);
  }

  async function handleSave() {
    setSaving(true);
    const scheduledAt = new Date(form.scheduledAt).toISOString();

    if (editId) {
      await fetch(`/api/followups/${editId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduledAt, note: form.note, reminderMinutesBefore: form.reminderMinutesBefore }),
      });
    } else {
      await fetch("/api/followups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ leadId, scheduledAt, note: form.note, reminderMinutesBefore: form.reminderMinutesBefore }),
      });
    }

    setSaving(false);
    setShowForm(false);
    fetchFollowUps();
  }

  async function markComplete(id: string) {
    await fetch(`/api/followups/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isCompleted: true }),
    });
    fetchFollowUps();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this follow-up?")) return;
    await fetch(`/api/followups/${id}`, { method: "DELETE" });
    fetchFollowUps();
  }

  const pending = followUps.filter((f) => !f.isCompleted);
  const completed = followUps.filter((f) => f.isCompleted);

  const inputCls = "w-full px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500";
  const labelCls = "block text-xs font-medium text-gray-600 mb-1";

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-800">Follow-ups</h3>
        <button
          onClick={startCreate}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          <Plus className="w-3.5 h-3.5" /> Schedule Follow-up
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-3">
          <h4 className="font-medium text-gray-800 text-sm">
            {editId ? "Edit Follow-up" : "Schedule a Follow-up"}
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>Date & Time *</label>
              <input
                type="datetime-local"
                className={inputCls}
                value={form.scheduledAt}
                onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value }))}
              />
            </div>
            <div>
              <label className={labelCls}>Reminder</label>
              <select
                className={inputCls}
                value={form.reminderMinutesBefore}
                onChange={(e) => setForm((f) => ({ ...f, reminderMinutesBefore: Number(e.target.value) }))}
              >
                {REMINDER_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            </div>
            <div className="col-span-2">
              <label className={labelCls}>Notes</label>
              <textarea
                rows={2}
                className={inputCls}
                value={form.note}
                onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
                placeholder="What's the purpose of this follow-up?"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleSave}
              disabled={saving || !form.scheduledAt}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" /> {saving ? "Saving…" : "Save"}
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="flex items-center gap-1.5 px-4 py-1.5 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
            >
              <X className="w-3.5 h-3.5" /> Cancel
            </button>
          </div>
        </div>
      )}

      {/* Pending */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2].map((i) => (
            <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : pending.length === 0 && !showForm ? (
        <div className="text-center py-8 text-sm text-gray-400 border border-dashed border-gray-200 rounded-xl">
          <CalendarClock className="w-6 h-6 mx-auto mb-2 opacity-40" />
          No follow-ups scheduled
        </div>
      ) : (
        <div className="space-y-2">
          {pending.map((fu) => {
            const isOverdue = new Date(fu.scheduledAt) < new Date();
            return (
              <div
                key={fu.id}
                className={cn(
                  "bg-white border rounded-xl p-3 flex items-start gap-3",
                  isOverdue ? "border-red-200 bg-red-50/30" : "border-gray-200"
                )}
              >
                <CalendarClock className={cn("w-4 h-4 mt-0.5 shrink-0", isOverdue ? "text-red-500" : "text-blue-500")} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-800">{formatDate(fu.scheduledAt)}</span>
                    {isOverdue && (
                      <span className="text-xs bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full font-medium">
                        Overdue
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 text-xs text-gray-400">
                    <Bell className="w-3 h-3" />
                    {REMINDER_OPTIONS.find((o) => o.value === fu.reminderMinutesBefore)?.label ?? `${fu.reminderMinutesBefore}m before`}
                    <span className="text-gray-300">·</span>
                    {fu.createdBy.name ?? fu.createdBy.email}
                  </div>
                  {fu.note && (
                    <p className="text-xs text-gray-600 mt-1">{fu.note}</p>
                  )}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button onClick={() => startEdit(fu)} className="text-gray-400 hover:text-blue-600 p-1">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => markComplete(fu.id)} title="Mark done" className="text-gray-400 hover:text-green-600 p-1">
                    <CheckCircle2 className="w-4 h-4" />
                  </button>
                  <button onClick={() => handleDelete(fu.id)} className="text-gray-400 hover:text-red-600 p-1">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Completed */}
      {completed.length > 0 && (
        <details className="group">
          <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-600 flex items-center gap-1 select-none">
            <Clock className="w-3 h-3" />
            {completed.length} completed follow-up{completed.length !== 1 ? "s" : ""}
          </summary>
          <div className="mt-2 space-y-1.5 pl-4 border-l-2 border-gray-100">
            {completed.map((fu) => (
              <div key={fu.id} className="flex items-start gap-2 py-1.5 opacity-60">
                <CheckCircle2 className="w-3.5 h-3.5 text-green-500 mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <span className="text-xs text-gray-500 line-through">{formatDate(fu.scheduledAt)}</span>
                  {fu.note && <p className="text-xs text-gray-400 mt-0.5">{fu.note}</p>}
                </div>
                <button onClick={() => handleDelete(fu.id)} className="text-gray-300 hover:text-red-400 p-0.5">
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
