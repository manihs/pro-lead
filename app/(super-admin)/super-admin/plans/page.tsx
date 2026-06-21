"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, X, Users, BarChart2, AlertCircle, CheckCircle } from "lucide-react";

type Plan = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  maxUsers: number;
  maxLeads: number;
  isActive: boolean;
  subscriptionCount: number;
};

const CURRENCIES = [
  { code: "USD", symbol: "$",   label: "USD — US Dollar" },
  { code: "INR", symbol: "₹",   label: "INR — Indian Rupee" },
  { code: "EUR", symbol: "€",   label: "EUR — Euro" },
  { code: "GBP", symbol: "£",   label: "GBP — British Pound" },
  { code: "AUD", symbol: "A$",  label: "AUD — Australian Dollar" },
  { code: "CAD", symbol: "CA$", label: "CAD — Canadian Dollar" },
  { code: "SGD", symbol: "S$",  label: "SGD — Singapore Dollar" },
  { code: "AED", symbol: "AED", label: "AED — UAE Dirham" },
];

function currencySymbol(code?: string | null) {
  return CURRENCIES.find((c) => c.code === (code ?? "USD"))?.symbol ?? "$";
}

const empty = { name: "", description: "", price: 0, currency: "USD", maxUsers: 5, maxLeads: 1000, isActive: true };

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");
  const [deleteError, setDeleteError] = useState<Record<string, string>>({});
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  function loadPlans() {
    fetch("/api/super-admin/plans")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setPlans(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => { loadPlans(); }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setFormError("");

    const url = editing ? `/api/super-admin/plans/${editing}` : "/api/super-admin/plans";
    const method = editing ? "PATCH" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...form,
        price: Number(form.price),
        maxUsers: Number(form.maxUsers),
        maxLeads: Number(form.maxLeads),
      }),
    });

    if (res.ok) {
      const saved = await res.json();
      if (editing) {
        setPlans((prev) => prev.map((p) => (p.id === editing ? { ...p, ...saved } : p)));
      } else {
        setPlans((prev) => [...prev, saved]);
      }
      setForm(empty);
      setEditing(null);
      setShowForm(false);
    } else {
      const body = await res.json().catch(() => ({}));
      setFormError(body.error ?? "Failed to save plan");
    }
    setSaving(false);
  }

  async function confirmAndDelete(id: string) {
    setDeleting(id);
    setConfirmDelete(null);
    setDeleteError((prev) => { const n = { ...prev }; delete n[id]; return n; });

    const res = await fetch(`/api/super-admin/plans/${id}`, { method: "DELETE" });
    if (res.ok) {
      setPlans((prev) => prev.filter((p) => p.id !== id));
    } else {
      const body = await res.json().catch(() => ({}));
      setDeleteError((prev) => ({ ...prev, [id]: body.error ?? "Delete failed" }));
    }
    setDeleting(null);
  }

  function startEdit(plan: Plan) {
    setForm({
      name: plan.name,
      description: plan.description ?? "",
      price: plan.price,
      currency: plan.currency ?? "USD",
      maxUsers: plan.maxUsers,
      maxLeads: plan.maxLeads,
      isActive: plan.isActive,
    });
    setEditing(plan.id);
    setShowForm(true);
    setFormError("");
    setConfirmDelete(null);
  }

  if (loading) return <div className="p-6 text-gray-500 text-sm">Loading…</div>;

  return (
    <div className="p-4 sm:p-6 space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Subscription Plans</h1>
          <p className="text-sm text-gray-500 mt-1">{plans.length} plan{plans.length !== 1 ? "s" : ""}</p>
        </div>
        <button
          onClick={() => { setForm(empty); setEditing(null); setShowForm(true); setFormError(""); setConfirmDelete(null); }}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">New Plan</span>
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-white border border-blue-200 rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-gray-900">{editing ? "Edit Plan" : "New Plan"}</h2>
            <button
              onClick={() => { setShowForm(false); setEditing(null); setForm(empty); setFormError(""); }}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Name */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Plan Name *</label>
              <input
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                required
                placeholder="e.g. Starter, Pro, Enterprise"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Currency + Price */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Price / month</label>
              <div className="flex gap-2">
                <select
                  value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}
                  className="border border-gray-300 rounded-lg px-2 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white w-36 shrink-0"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code}>{c.label}</option>
                  ))}
                </select>
                <div className="relative flex-1">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400 pointer-events-none">
                    {currencySymbol(form.currency)}
                  </span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.price}
                    onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                    className="w-full border border-gray-300 rounded-lg pl-8 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
            </div>

            {/* Max Users */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Max Team Members</label>
              <input
                type="number"
                min="1"
                value={form.maxUsers}
                onChange={(e) => setForm({ ...form, maxUsers: Number(e.target.value) })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Max Leads */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Max Leads</label>
              <input
                type="number"
                min="1"
                value={form.maxLeads}
                onChange={(e) => setForm({ ...form, maxLeads: Number(e.target.value) })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Description */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-gray-700 mb-1">Description</label>
              <input
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Brief description of this plan…"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* Active */}
            <div className="sm:col-span-2 flex items-center gap-2">
              <input
                type="checkbox"
                id="isActive"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="rounded border-gray-300"
              />
              <label htmlFor="isActive" className="text-sm text-gray-700">
                Active — visible to new organizations
              </label>
            </div>

            {formError && (
              <p className="sm:col-span-2 text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{formError}</p>
            )}

            <div className="sm:col-span-2 flex gap-2 justify-end">
              <button
                type="button"
                onClick={() => { setShowForm(false); setEditing(null); setForm(empty); setFormError(""); }}
                className="px-4 py-2 text-sm border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium"
              >
                {saving ? "Saving…" : editing ? "Update Plan" : "Create Plan"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Plan cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {plans.map((plan) => {
          const subCount = plan.subscriptionCount ?? 0;
          const symbol = currencySymbol(plan.currency);
          const err = deleteError[plan.id];
          const isConfirming = confirmDelete === plan.id;
          const isDeleting = deleting === plan.id;

          return (
            <div
              key={plan.id}
              className={`bg-white border rounded-xl p-5 space-y-3 transition-all ${
                plan.isActive ? "border-gray-200" : "border-gray-100 opacity-60"
              }`}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">{plan.name}</h3>
                  {plan.description && (
                    <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">{plan.description}</p>
                  )}
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                    plan.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                  }`}>
                    {plan.isActive ? "Active" : "Inactive"}
                  </span>
                  {subCount > 0 && (
                    <span className="text-xs px-2 py-0.5 rounded-full font-medium bg-blue-100 text-blue-700">
                      {subCount} org{subCount !== 1 ? "s" : ""}
                    </span>
                  )}
                </div>
              </div>

              {/* Price */}
              <div className="text-2xl font-bold text-gray-900">
                {symbol}{plan.price.toLocaleString()}
                <span className="text-sm font-normal text-gray-500">/mo</span>
                {plan.currency && plan.currency !== "USD" && (
                  <span className="ml-2 text-xs font-normal text-gray-400">{plan.currency}</span>
                )}
              </div>

              {/* Limits */}
              <div className="grid grid-cols-2 gap-2 text-xs text-gray-600">
                <div className="bg-gray-50 rounded px-2 py-1.5 flex items-center gap-1.5">
                  <Users className="w-3 h-3 text-gray-400" />
                  <span><span className="font-semibold text-gray-900">{plan.maxUsers}</span> users</span>
                </div>
                <div className="bg-gray-50 rounded px-2 py-1.5 flex items-center gap-1.5">
                  <BarChart2 className="w-3 h-3 text-gray-400" />
                  <span><span className="font-semibold text-gray-900">{plan.maxLeads.toLocaleString()}</span> leads</span>
                </div>
              </div>

              {/* In-use warning */}
              {subCount > 0 && (
                <div className="flex items-start gap-1.5 text-xs text-blue-700 bg-blue-50 px-2.5 py-2 rounded-lg">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>
                    {subCount} organization{subCount !== 1 ? "s are" : " is"} on this plan.
                    Move them to another plan before deleting.
                  </span>
                </div>
              )}

              {/* Delete error */}
              {err && (
                <div className="flex items-start gap-1.5 text-xs text-red-700 bg-red-50 px-2.5 py-2 rounded-lg">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                  <span>{err}</span>
                </div>
              )}

              {/* Inline confirm delete */}
              {isConfirming && (
                <div className="bg-red-50 border border-red-200 rounded-lg px-3 py-2.5 space-y-2">
                  <p className="text-xs font-medium text-red-700">Delete &quot;{plan.name}&quot;? This cannot be undone.</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => confirmAndDelete(plan.id)}
                      disabled={isDeleting}
                      className="flex items-center gap-1 text-xs px-3 py-1.5 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 font-medium"
                    >
                      <CheckCircle className="w-3 h-3" /> Yes, delete
                    </button>
                    <button
                      onClick={() => setConfirmDelete(null)}
                      className="text-xs px-3 py-1.5 border border-red-200 text-red-600 rounded-lg hover:bg-white"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              {/* Actions */}
              {!isConfirming && (
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => startEdit(plan)}
                    className="flex items-center gap-1.5 text-xs px-3 py-1.5 border border-gray-200 rounded-lg hover:bg-gray-50 text-gray-600 transition-colors"
                  >
                    <Pencil className="w-3 h-3" /> Edit
                  </button>
                  <button
                    onClick={() => {
                      if (subCount > 0) return;
                      setDeleteError((prev) => { const n = { ...prev }; delete n[plan.id]; return n; });
                      setConfirmDelete(plan.id);
                    }}
                    disabled={isDeleting || subCount > 0}
                    title={subCount > 0 ? `${subCount} org${subCount !== 1 ? "s are" : " is"} using this plan` : "Delete plan"}
                    className={`flex items-center gap-1.5 text-xs px-3 py-1.5 border rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                      subCount > 0
                        ? "border-gray-200 text-gray-400 cursor-not-allowed"
                        : "border-red-200 text-red-600 hover:bg-red-50"
                    }`}
                  >
                    <Trash2 className="w-3 h-3" />
                    {isDeleting ? "Deleting…" : "Delete"}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {plans.length === 0 && (
        <div className="text-center py-12 text-gray-500 text-sm bg-white border border-gray-200 rounded-xl">
          No plans yet. Create your first plan to get started.
        </div>
      )}
    </div>
  );
}
