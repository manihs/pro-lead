"use client";

import { useEffect, useState } from "react";
import { Save, Bell } from "lucide-react";

type Settings = {
  onLeadAssigned: boolean;
  onStatusChange: boolean;
  onScoreThreshold: boolean;
  scoreThresholdValue: number;
};

export default function NotificationSettings() {
  const [settings, setSettings] = useState<Settings>({
    onLeadAssigned: true,
    onStatusChange: true,
    onScoreThreshold: false,
    scoreThresholdValue: 50,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/settings/notifications")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data && !data.error) setSettings(data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    setSaving(true);
    await fetch("/api/settings/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  const Toggle = ({ value, onChange, label, description }: {
    value: boolean; onChange: (v: boolean) => void; label: string; description: string;
  }) => (
    <div className="flex items-start justify-between py-4 border-b border-gray-100 last:border-0">
      <div className="flex-1 pr-4">
        <p className="text-sm font-medium text-gray-800">{label}</p>
        <p className="text-xs text-gray-500 mt-0.5">{description}</p>
      </div>
      <button
        onClick={() => onChange(!value)}
        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${value ? "bg-blue-600" : "bg-gray-200"}`}
      >
        <span className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform ${value ? "translate-x-6" : "translate-x-1"}`} />
      </button>
    </div>
  );

  if (loading) {
    return <div className="flex items-center justify-center h-40"><div className="w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" /></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
          <Bell className="w-5 h-5 text-blue-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Email Notifications</h2>
          <p className="text-sm text-gray-500">Choose which events trigger email notifications for you</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 px-6">
        <Toggle
          value={settings.onLeadAssigned}
          onChange={(v) => setSettings((s) => ({ ...s, onLeadAssigned: v }))}
          label="Lead Assigned"
          description="Receive an email when a lead is assigned to you"
        />
        <Toggle
          value={settings.onStatusChange}
          onChange={(v) => setSettings((s) => ({ ...s, onStatusChange: v }))}
          label="Status Changed"
          description="Receive an email when the status of one of your leads changes"
        />
        <Toggle
          value={settings.onScoreThreshold}
          onChange={(v) => setSettings((s) => ({ ...s, onScoreThreshold: v }))}
          label="Score Threshold Reached"
          description="Receive an email when a lead reaches a certain score"
        />
        {settings.onScoreThreshold && (
          <div className="pb-4">
            <label className="block text-sm text-gray-600 mb-1">Threshold value</label>
            <input
              type="number"
              min={1}
              max={1000}
              value={settings.scoreThresholdValue}
              onChange={(e) => setSettings((s) => ({ ...s, scoreThresholdValue: Number(e.target.value) }))}
              className="w-28 px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="flex items-center gap-2 px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
      >
        <Save className="w-4 h-4" />
        {saving ? "Saving…" : saved ? "Saved!" : "Save Preferences"}
      </button>
    </div>
  );
}
