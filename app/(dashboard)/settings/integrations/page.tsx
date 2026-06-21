"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2, Copy, Check, Eye, EyeOff, RefreshCw, Zap, Code2, Globe } from "lucide-react";
import Header from "@/components/layout/header";
import { formatDate } from "@/lib/utils";

type ApiKey = {
  id: string;
  name: string;
  key: string;
  isActive: boolean;
  createdAt: string;
  lastUsedAt: string | null;
};

type Tab = "keys" | "js" | "html" | "api";

function useClipboard() {
  const [copied, setCopied] = useState<string | null>(null);
  function copy(text: string, id: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(id);
      setTimeout(() => setCopied(null), 2000);
    });
  }
  return { copied, copy };
}

function CodeBlock({ code, id, label }: { code: string; id: string; label?: string }) {
  const { copied, copy } = useClipboard();
  return (
    <div className="relative group">
      {label && <p className="text-xs font-medium text-gray-500 mb-1">{label}</p>}
      <pre className="bg-gray-900 text-gray-100 text-xs rounded-lg p-4 overflow-x-auto leading-relaxed whitespace-pre-wrap break-all">
        {code}
      </pre>
      <button
        onClick={() => copy(code, id)}
        className="absolute top-2 right-2 p-1.5 rounded bg-gray-700 text-gray-300 hover:bg-gray-600 transition-colors"
        title="Copy"
      >
        {copied === id ? <Check className="w-3.5 h-3.5 text-green-400" /> : <Copy className="w-3.5 h-3.5" />}
      </button>
    </div>
  );
}

export default function IntegrationsPage() {
  const [keys, setKeys] = useState<ApiKey[]>([]);
  const [loading, setLoading] = useState(true);
  const [newKeyName, setNewKeyName] = useState("");
  const [creating, setCreating] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [visibleKeys, setVisibleKeys] = useState<Set<string>>(new Set());
  const [tab, setTab] = useState<Tab>("keys");
  const [selectedKey, setSelectedKey] = useState<string>("");
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [createError, setCreateError] = useState<string | null>(null);

  const baseUrl = typeof window !== "undefined" ? window.location.origin : "https://your-domain.com";

  useEffect(() => {
    fetch("/api/settings/api-keys")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        const arr = Array.isArray(data) ? data : [];
        setKeys(arr);
        if (arr.length > 0 && !selectedKey) setSelectedKey(arr[0].key);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function createKey(e: React.FormEvent) {
    e.preventDefault();
    if (!newKeyName.trim()) return;
    setCreating(true);
    setCreateError(null);
    try {
      const res = await fetch("/api/settings/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newKeyName.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setKeys((prev) => [data, ...prev]);
        if (!selectedKey) setSelectedKey(data.key);
        setVisibleKeys((prev) => new Set([...prev, data.id]));
        setNewKeyName("");
        setShowForm(false);
      } else {
        setCreateError(data?.error ?? `Error ${res.status}`);
      }
    } catch {
      setCreateError("Network error. Please try again.");
    } finally {
      setCreating(false);
    }
  }

  async function revokeKey(id: string) {
    const key = keys.find((k) => k.id === id);
    if (!key) return;
    const res = await fetch(`/api/settings/api-keys/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !key.isActive }),
    });
    if (res.ok) {
      const updated = await res.json();
      setKeys((prev) => prev.map((k) => (k.id === id ? updated : k)));
    }
  }

  async function deleteKey(id: string) {
    setDeleting(id);
    const res = await fetch(`/api/settings/api-keys/${id}`, { method: "DELETE" });
    if (res.ok) {
      setKeys((prev) => prev.filter((k) => k.id !== id));
      setDeleteConfirm(null);
      if (selectedKey === keys.find((k) => k.id === id)?.key) {
        setSelectedKey(keys.find((k) => k.id !== id)?.key ?? "");
      }
    }
    setDeleting(null);
  }

  function toggleVisible(id: string) {
    setVisibleKeys((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  // ── Snippet generators ──────────────────────────────────────────────────
  const apiUrl = `${baseUrl}/api/public/leads`;
  const key = selectedKey || "lsm_YOUR_API_KEY";

  const jsSnippet = `<!-- LeadSM Web Capture — paste before </body> -->
<script>
(function () {
  var LSM_KEY = "${key}";
  var LSM_URL = "${apiUrl}";

  function submitToLeadSM(form) {
    var data = { _page: document.title, _referrer: document.referrer };
    new FormData(form).forEach(function (v, k) { data[k] = v; });
    fetch(LSM_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": LSM_KEY },
      body: JSON.stringify(data),
    }).then(function (r) { return r.json(); }).then(function (res) {
      if (res.success) {
        var msg = form.querySelector("[data-leadsm-success]");
        if (msg) { msg.style.display = "block"; form.style.display = "none"; }
        form.dispatchEvent(new CustomEvent("leadsm:success", { detail: res }));
      }
    }).catch(console.error);
  }

  document.addEventListener("DOMContentLoaded", function () {
    // Auto-attach to any form with data-leadsm attribute
    document.querySelectorAll("form[data-leadsm]").forEach(function (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        submitToLeadSM(form);
      });
    });
  });
})();
</script>`;

  const htmlFormSnippet = `<!-- LeadSM Capture Form — paste anywhere on your page -->
<form data-leadsm action="${apiUrl}" method="POST">
  <input type="hidden" name="_form" value="Contact Form" />

  <div>
    <label>First Name</label>
    <input type="text" name="first_name" required />
  </div>
  <div>
    <label>Last Name</label>
    <input type="text" name="last_name" />
  </div>
  <div>
    <label>Email</label>
    <input type="email" name="email" required />
  </div>
  <div>
    <label>Phone</label>
    <input type="tel" name="phone" />
  </div>
  <div>
    <label>Company</label>
    <input type="text" name="company" />
  </div>
  <div>
    <label>Message</label>
    <textarea name="message"></textarea>
  </div>

  <button type="submit">Send</button>
  <p data-leadsm-success style="display:none">
    Thank you! We will be in touch shortly.
  </p>
</form>

<!-- Include the LeadSM script (see JS Snippet tab) -->`;

  const curlSnippet = `# REST API — submit a lead programmatically
curl -X POST "${apiUrl}" \\
  -H "Content-Type: application/json" \\
  -H "x-api-key: ${key}" \\
  -d '{
    "first_name": "Jane",
    "last_name": "Smith",
    "email": "jane@example.com",
    "phone": "+1 555 0100",
    "company": "Acme Inc",
    "message": "Interested in your product",
    "_source": "Website",
    "_page": "Pricing page"
  }'

# Response
# { "success": true, "id": "clx...", "message": "Lead captured successfully" }

# Field aliases accepted:
#   name / full_name / fullname          → first & last name
#   email / email_address                → email
#   phone / mobile / telephone           → phone
#   company / organization / business    → company
#   message / notes / comments / enquiry → notes
#   website / url                        → website
#   _source                              → match source by name
#   _page                                → added to notes
#   _form                                → added to notes
#   _referrer                            → added to notes`;

  const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: "keys",  label: "API Keys",    icon: Zap },
    { id: "js",    label: "JS Snippet",  icon: Code2 },
    { id: "html",  label: "HTML Form",   icon: Globe },
    { id: "api",   label: "REST / cURL", icon: RefreshCw },
  ];

  return (
    <div className="flex flex-col h-full">
      <Header title="Integrations" />
      <div className="flex-1 p-4 sm:p-6 max-w-4xl space-y-6">

        {/* Intro */}
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-800">
          <p className="font-semibold mb-1">Capture leads from any website form</p>
          <p className="text-blue-700">
            Generate an API key, then use the JS snippet, HTML form, or REST API to push leads
            directly into LeadSM from any page — no backend required.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-xl w-fit">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                tab === id ? "bg-white text-gray-900 shadow-sm" : "text-gray-500 hover:text-gray-700"
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {label}
            </button>
          ))}
        </div>

        {/* ── API Keys tab ── */}
        {tab === "keys" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Keys authenticate requests to the public endpoint. Keep them secret.
              </p>
              <button
                onClick={() => setShowForm(true)}
                className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                <Plus className="w-4 h-4" /> New Key
              </button>
            </div>

            {showForm && (
              <div className="bg-white border border-blue-200 rounded-xl p-4 space-y-2">
                <form onSubmit={createKey} className="flex gap-2">
                  <input
                    autoFocus
                    value={newKeyName}
                    onChange={(e) => { setNewKeyName(e.target.value); setCreateError(null); }}
                    placeholder="Key name (e.g. Website, Landing Page)"
                    className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="submit"
                    disabled={creating}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
                  >
                    {creating ? "Creating…" : "Create"}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setShowForm(false); setCreateError(null); }}
                    className="px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                </form>
                {createError && (
                  <p className="text-xs text-red-600 px-1">{createError}</p>
                )}
              </div>
            )}

            {loading ? (
              <div className="space-y-2">
                {[1, 2].map((i) => <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />)}
              </div>
            ) : keys.length === 0 ? (
              <div className="text-center py-10 text-sm text-gray-400 bg-white border border-gray-200 rounded-xl">
                No API keys yet. Create one to get started.
              </div>
            ) : (
              <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100">
                {keys.map((k) => {
                  const isVisible = visibleKeys.has(k.id);
                  const isConfirming = deleteConfirm === k.id;
                  return (
                    <div key={k.id} className="p-4 space-y-2">
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm text-gray-900">{k.name}</span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                            k.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                          }`}>
                            {k.isActive ? "Active" : "Revoked"}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => revokeKey(k.id)}
                            className={`text-xs px-3 py-1.5 rounded-lg border font-medium transition-colors ${
                              k.isActive
                                ? "border-orange-200 text-orange-600 hover:bg-orange-50"
                                : "border-green-200 text-green-600 hover:bg-green-50"
                            }`}
                          >
                            {k.isActive ? "Revoke" : "Re-enable"}
                          </button>
                          {isConfirming ? (
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => deleteKey(k.id)}
                                disabled={deleting === k.id}
                                className="text-xs px-2.5 py-1.5 bg-red-600 text-white rounded-lg font-medium hover:bg-red-700 disabled:opacity-50"
                              >
                                {deleting === k.id ? "…" : "Delete"}
                              </button>
                              <button
                                onClick={() => setDeleteConfirm(null)}
                                className="text-xs px-2.5 py-1.5 border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => setDeleteConfirm(k.id)}
                              className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                              title="Delete key"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Key value */}
                      <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-2">
                        <code className="flex-1 text-xs font-mono text-gray-700 break-all">
                          {isVisible ? k.key : k.key.slice(0, 8) + "•".repeat(20)}
                        </code>
                        <button onClick={() => toggleVisible(k.id)} className="text-gray-400 hover:text-gray-600 shrink-0">
                          {isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          onClick={() => { navigator.clipboard.writeText(k.key); setSelectedKey(k.key); }}
                          className="text-gray-400 hover:text-blue-600 shrink-0"
                          title="Copy key"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <p className="text-xs text-gray-400">
                        Created {formatDate(k.createdAt)}
                        {k.lastUsedAt && <> · Last used {formatDate(k.lastUsedAt)}</>}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ── JS Snippet tab ── */}
        {tab === "js" && (
          <div className="space-y-4">
            <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
              <h2 className="font-semibold text-gray-900">JavaScript Snippet — intercept any existing form</h2>
              <ol className="list-decimal list-inside text-sm text-gray-600 space-y-1.5">
                <li>Add <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">data-leadsm</code> attribute to any form on your site.</li>
                <li>Paste the script below before <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">&lt;/body&gt;</code>.</li>
                <li>On submit, form data is sent to LeadSM without redirecting the user.</li>
              </ol>

              {keys.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Select API Key</label>
                  <select
                    value={selectedKey}
                    onChange={(e) => setSelectedKey(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {keys.filter((k) => k.isActive).map((k) => (
                      <option key={k.id} value={k.key}>{k.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <CodeBlock code={jsSnippet} id="js" />

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-xs text-amber-800">
                <strong>How it works:</strong> The script finds every{" "}
                <code className="bg-amber-100 px-1 rounded">{"<form data-leadsm>"}</code> on the page
                and intercepts the submit event. All field values are posted to LeadSM. Field names are
                mapped automatically (see REST tab for full alias list). Add a{" "}
                <code className="bg-amber-100 px-1 rounded">data-leadsm-success</code> element inside
                the form to show a thank-you message on success.
              </div>
            </div>
          </div>
        )}

        {/* ── HTML Form tab ── */}
        {tab === "html" && (
          <div className="space-y-4">
            <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
              <h2 className="font-semibold text-gray-900">Ready-made HTML Form</h2>
              <p className="text-sm text-gray-600">
                Paste this anywhere on your site. Include the JS snippet (from the JS Snippet tab) for
                AJAX submission, or it will submit as a standard POST.
              </p>

              {keys.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Select API Key</label>
                  <select
                    value={selectedKey}
                    onChange={(e) => setSelectedKey(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {keys.filter((k) => k.isActive).map((k) => (
                      <option key={k.id} value={k.key}>{k.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <CodeBlock code={htmlFormSnippet} id="html" />

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-gray-600">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="font-semibold text-gray-800 mb-1">Supported input names</p>
                  <p>name, first_name, last_name, email, phone, mobile, company, website, message, notes, comments…</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="font-semibold text-gray-800 mb-1">Meta fields (hidden inputs)</p>
                  <p><code>_form</code> — form identifier<br /><code>_source</code> — match a LeadSM source<br /><code>_page</code> — page title/URL</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ── REST / cURL tab ── */}
        {tab === "api" && (
          <div className="space-y-4">
            <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
              <h2 className="font-semibold text-gray-900">REST API</h2>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-0.5">Endpoint</p>
                  <code className="text-xs break-all">{apiUrl}</code>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-0.5">Method</p>
                  <code className="text-xs">POST</code>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-0.5">Auth header</p>
                  <code className="text-xs">x-api-key: lsm_…</code>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500 mb-0.5">Content-Type</p>
                  <code className="text-xs">application/json</code>
                </div>
              </div>

              {keys.length > 0 && (
                <div>
                  <label className="block text-xs font-medium text-gray-700 mb-1">Select API Key</label>
                  <select
                    value={selectedKey}
                    onChange={(e) => setSelectedKey(e.target.value)}
                    className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {keys.filter((k) => k.isActive).map((k) => (
                      <option key={k.id} value={k.key}>{k.name}</option>
                    ))}
                  </select>
                </div>
              )}

              <CodeBlock code={curlSnippet} id="curl" />
            </div>
          </div>
        )}

      </div>
    </div>
  );
}
