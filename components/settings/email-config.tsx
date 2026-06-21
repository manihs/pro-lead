"use client";

import { useEffect, useState } from "react";
import {
  Plus, Trash2, CheckCircle, Mail, Send, Pencil, X, Check, Zap,
} from "lucide-react";
import { cn } from "@/lib/utils";

const PROVIDERS = [
  { value: "GMAIL", label: "Gmail", desc: "Use Gmail with App Password or OAuth2" },
  { value: "HOSTINGER", label: "Hostinger", desc: "Hostinger SMTP mail service" },
  { value: "SMTP", label: "Generic SMTP", desc: "Any SMTP server" },
  { value: "OTHER", label: "Other", desc: "Custom email provider" },
];

type EmailConfig = {
  id: string;
  name: string;
  provider: string;
  host: string | null;
  port: number | null;
  fromName: string | null;
  fromEmail: string;
  isActive: boolean;
  createdAt: string;
};

type FormData = {
  name: string;
  provider: string;
  host: string;
  port: number;
  secure: boolean;
  username: string;
  password: string;
  fromName: string;
  fromEmail: string;
};

const DEFAULT_FORM: FormData = {
  name: "", provider: "GMAIL", host: "smtp.gmail.com", port: 587,
  secure: false, username: "", password: "", fromName: "", fromEmail: "",
};

const PROVIDER_DEFAULTS: Record<string, Partial<FormData>> = {
  GMAIL: { host: "smtp.gmail.com", port: 587, secure: false },
  HOSTINGER: { host: "smtp.hostinger.com", port: 465, secure: true },
  SMTP: { host: "", port: 587, secure: false },
  OTHER: { host: "", port: 587, secure: false },
};

export default function EmailConfigManager() {
  const [configs, setConfigs] = useState<EmailConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<FormData>(DEFAULT_FORM);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  const fetchConfigs = async () => {
    try {
      const res = await fetch("/api/settings/email");
      const data = res.ok ? await res.json() : null;
      setConfigs(Array.isArray(data) ? data : []);
    } catch {
      setConfigs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchConfigs(); }, []);

  function startCreate() {
    setForm(DEFAULT_FORM);
    setEditId(null);
    setShowForm(true);
    setTestResult(null);
  }

  function setProvider(provider: string) {
    setForm((f) => ({ ...f, provider, ...PROVIDER_DEFAULTS[provider] }));
  }

  async function handleSave() {
    setSaving(true);
    const res = await fetch(editId ? `/api/settings/email/${editId}` : "/api/settings/email", {
      method: editId ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setSaving(false);
    if (res.ok) { setShowForm(false); fetchConfigs(); }
  }

  async function setActive(id: string) {
    await fetch(`/api/settings/email/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ setActive: true }),
    });
    fetchConfigs();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this email configuration?")) return;
    await fetch(`/api/settings/email/${id}`, { method: "DELETE" });
    fetchConfigs();
  }

  async function handleTest() {
    setTesting(true);
    setTestResult(null);
    try {
      const res = await fetch("/api/settings/email/test", { method: "POST" });
      const data = res.ok || res.status < 500 ? await res.json().catch(() => ({})) : {};
      setTestResult(res.ok ? { ok: true, message: "Test email sent successfully!" } : { ok: false, message: data.error ?? "Test failed" });
    } catch {
      setTestResult({ ok: false, message: "Test failed" });
    } finally {
      setTesting(false);
    }
  }

  const inputCls = "w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";
  const labelCls = "block text-xs font-medium text-gray-600 mb-1";

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Email Providers</h2>
          <p className="text-sm text-gray-500 mt-0.5">Configure the email service for sending notifications to team members</p>
        </div>
        <div className="flex gap-2">
          {configs.some((c) => c.isActive) && (
            <button
              onClick={handleTest}
              disabled={testing}
              className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
            >
              <Send className="w-4 h-4" />
              {testing ? "Sending…" : "Test Email"}
            </button>
          )}
          <button
            onClick={startCreate}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" /> Add Provider
          </button>
        </div>
      </div>

      {testResult && (
        <div className={cn("flex items-center gap-2 px-4 py-3 rounded-lg text-sm", testResult.ok ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700")}>
          {testResult.ok ? <CheckCircle className="w-4 h-4" /> : <X className="w-4 h-4" />}
          {testResult.message}
        </div>
      )}

      {showForm && (
        <div className="bg-white rounded-xl border border-blue-200 p-6 space-y-4">
          <h3 className="font-semibold text-gray-900">{editId ? "Edit" : "Add"} Email Provider</h3>

          <div>
            <label className={labelCls}>Provider</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {PROVIDERS.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => setProvider(p.value)}
                  className={cn(
                    "text-left p-3 border rounded-lg transition-colors",
                    form.provider === p.value ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:border-gray-300"
                  )}
                >
                  <div className="text-sm font-medium text-gray-800">{p.label}</div>
                  <div className="text-xs text-gray-500">{p.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className={labelCls}>Config Name *</label>
              <input className={inputCls} placeholder="e.g. Gmail Main" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>From Name</label>
              <input className={inputCls} placeholder="LeadSM" value={form.fromName} onChange={(e) => setForm((f) => ({ ...f, fromName: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>From Email *</label>
              <input type="email" className={inputCls} value={form.fromEmail} onChange={(e) => setForm((f) => ({ ...f, fromEmail: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Username / Email</label>
              <input className={inputCls} value={form.username} onChange={(e) => setForm((f) => ({ ...f, username: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Password / App Password</label>
              <input type="password" className={inputCls} value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>SMTP Host</label>
              <input className={inputCls} value={form.host} onChange={(e) => setForm((f) => ({ ...f, host: e.target.value }))} />
            </div>
            <div>
              <label className={labelCls}>Port</label>
              <input type="number" className={inputCls} value={form.port} onChange={(e) => setForm((f) => ({ ...f, port: Number(e.target.value) }))} />
            </div>
            <div className="flex items-center gap-2 pt-4">
              <input
                type="checkbox"
                id="secure"
                checked={form.secure}
                onChange={(e) => setForm((f) => ({ ...f, secure: e.target.checked }))}
                className="rounded border-gray-300 text-blue-600"
              />
              <label htmlFor="secure" className="text-sm text-gray-700">Use SSL/TLS</label>
            </div>
          </div>

          <div className="flex gap-2">
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              <Check className="w-4 h-4" /> {saving ? "Saving…" : "Save"}
            </button>
            <button
              onClick={() => setShowForm(false)}
              className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
            >
              <X className="w-4 h-4" /> Cancel
            </button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {loading ? (
          <div className="flex items-center justify-center h-32">
            <div className="w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : configs.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-gray-300 p-10 text-center">
            <Mail className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="text-sm text-gray-500">No email providers configured yet</p>
          </div>
        ) : (
          configs.map((config) => (
            <div
              key={config.id}
              className={cn(
                "bg-white rounded-xl border p-4 flex items-center gap-4",
                config.isActive ? "border-green-400 shadow-sm" : "border-gray-200"
              )}
            >
              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5 text-blue-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-900 text-sm">{config.name}</span>
                  <span className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">{config.provider}</span>
                  {config.isActive && (
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
                      <Zap className="w-3 h-3" /> Active
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  {config.fromName} &lt;{config.fromEmail}&gt;
                  {config.host && ` · ${config.host}:${config.port}`}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!config.isActive && (
                  <button
                    onClick={() => setActive(config.id)}
                    className="text-xs px-3 py-1.5 border border-green-300 text-green-700 rounded-lg hover:bg-green-50"
                  >
                    Set Active
                  </button>
                )}
                <button onClick={() => handleDelete(config.id)} className="text-gray-400 hover:text-red-600">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
