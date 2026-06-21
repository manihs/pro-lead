"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import { Search, CheckCircle, XCircle, Trash2, ExternalLink, ChevronRight } from "lucide-react";
import { formatDate } from "@/lib/utils";

type Plan = { id: string; name: string };
type Org = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  createdAt: string;
  _count: { users: number; leads: number };
  subscription: {
    status: string;
    plan: { name: string } | null;
    trialEndsAt: string | null;
    notes: string | null;
  } | null;
};

const STATUS_OPTIONS = ["TRIAL", "ACTIVE", "INACTIVE", "EXPIRED"];

const statusColor: Record<string, string> = {
  TRIAL: "bg-yellow-100 text-yellow-700",
  ACTIVE: "bg-green-100 text-green-700",
  INACTIVE: "bg-gray-100 text-gray-500",
  EXPIRED: "bg-red-100 text-red-700",
};

export default function OrganizationsPage() {
  const [orgs, setOrgs] = useState<Org[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);

  // Filters
  const [search, setSearch] = useState("");
  const [filterActive, setFilterActive] = useState<"all" | "active" | "inactive">("all");
  const [filterSubStatus, setFilterSubStatus] = useState("all");
  const [filterPlan, setFilterPlan] = useState("all");

  useEffect(() => {
    Promise.all([
      fetch("/api/super-admin/organizations").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/super-admin/plans").then((r) => (r.ok ? r.json() : null)),
    ]).then(([o, p]) => {
      setOrgs(Array.isArray(o) ? o : []);
      setPlans(Array.isArray(p) ? p : []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return orgs.filter((o) => {
      if (search && !o.name.toLowerCase().includes(search.toLowerCase()) && !o.slug.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterActive === "active" && !o.isActive) return false;
      if (filterActive === "inactive" && o.isActive) return false;
      if (filterSubStatus !== "all" && o.subscription?.status !== filterSubStatus) return false;
      if (filterPlan !== "all" && o.subscription?.plan?.name !== filterPlan) return false;
      return true;
    });
  }, [orgs, search, filterActive, filterSubStatus, filterPlan]);

  async function updateOrg(id: string, data: Record<string, unknown>) {
    setSaving(id);
    const res = await fetch(`/api/super-admin/organizations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      const updated = await res.json();
      setOrgs((prev) => prev.map((o) => (o.id === id ? updated : o)));
    }
    setSaving(null);
  }

  async function deleteOrg(id: string, name: string) {
    if (!confirm(`Delete "${name}" and ALL its data? This cannot be undone.`)) return;
    setDeleting(id);
    const res = await fetch(`/api/super-admin/organizations/${id}`, { method: "DELETE" });
    if (res.ok) {
      setOrgs((prev) => prev.filter((o) => o.id !== id));
    } else {
      alert("Delete failed. Please try again.");
    }
    setDeleting(null);
  }

  if (loading) {
    return (
      <div className="p-4 sm:p-6 space-y-3">
        <div className="h-8 w-48 bg-gray-100 rounded animate-pulse" />
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Organizations</h1>
          <p className="text-sm text-gray-500 mt-0.5">{orgs.length} total · {filtered.length} shown</p>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or slug…"
            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {/* Active filter */}
          {(["all", "active", "inactive"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setFilterActive(v)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                filterActive === v
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {v === "all" ? "All" : v === "active" ? "Active" : "Inactive"}
            </button>
          ))}
          <div className="w-px bg-gray-200 self-stretch" />
          <select
            value={filterSubStatus}
            onChange={(e) => setFilterSubStatus(e.target.value)}
            className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white"
          >
            <option value="all">Any status</option>
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
          <select
            value={filterPlan}
            onChange={(e) => setFilterPlan(e.target.value)}
            className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white"
          >
            <option value="all">Any plan</option>
            {plans.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
          </select>
          {(search || filterActive !== "all" || filterSubStatus !== "all" || filterPlan !== "all") && (
            <button
              onClick={() => { setSearch(""); setFilterActive("all"); setFilterSubStatus("all"); setFilterPlan("all"); }}
              className="text-xs text-gray-500 hover:text-gray-700 underline"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Organization</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Plan</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Sub Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Trial Ends</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Users</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Leads</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((org) => (
                <tr key={org.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <Link href={`/super-admin/organizations/${org.id}`} className="group">
                      <p className="font-medium text-gray-900 group-hover:text-blue-600 transition-colors flex items-center gap-1">
                        {org.name}
                        <ExternalLink className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </p>
                      <p className="text-xs text-gray-400">{org.slug} · {formatDate(org.createdAt)}</p>
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    {org.isActive ? (
                      <span className="flex items-center gap-1 text-green-600 text-xs font-medium">
                        <CheckCircle className="w-3.5 h-3.5" /> Active
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-red-500 text-xs font-medium">
                        <XCircle className="w-3.5 h-3.5" /> Inactive
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={org.subscription?.plan?.name ?? ""}
                      onChange={(e) => {
                        const plan = plans.find((p) => p.name === e.target.value);
                        if (plan) updateOrg(org.id, { planId: plan.id });
                      }}
                      disabled={saving === org.id}
                      className="text-xs border border-gray-200 rounded px-2 py-1 bg-white max-w-32"
                    >
                      {!org.subscription && <option value="">No plan</option>}
                      {plans.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-3">
                    <select
                      value={org.subscription?.status ?? ""}
                      onChange={(e) => updateOrg(org.id, { subscriptionStatus: e.target.value })}
                      disabled={saving === org.id || !org.subscription}
                      className={`text-xs border-0 rounded px-2 py-1 font-medium ${statusColor[org.subscription?.status ?? ""] ?? "bg-gray-100 text-gray-400"}`}
                    >
                      {!org.subscription && <option value="">None</option>}
                      {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">
                    {org.subscription?.trialEndsAt
                      ? formatDate(org.subscription.trialEndsAt)
                      : <span className="text-gray-300">—</span>}
                  </td>
                  <td className="px-4 py-3 text-gray-600">{org._count.users}</td>
                  <td className="px-4 py-3 text-gray-600">{org._count.leads}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => updateOrg(org.id, { isActive: !org.isActive })}
                        disabled={saving === org.id}
                        className={`text-xs px-2.5 py-1 rounded font-medium transition-colors disabled:opacity-50 ${
                          org.isActive
                            ? "bg-red-50 text-red-600 hover:bg-red-100"
                            : "bg-green-50 text-green-600 hover:bg-green-100"
                        }`}
                      >
                        {saving === org.id ? "…" : org.isActive ? "Deactivate" : "Activate"}
                      </button>
                      <button
                        onClick={() => deleteOrg(org.id, org.name)}
                        disabled={deleting === org.id}
                        className="p-1 text-gray-300 hover:text-red-500 transition-colors disabled:opacity-50"
                        title="Delete organization"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <Link href={`/super-admin/organizations/${org.id}`} className="p-1 text-gray-300 hover:text-blue-500 transition-colors">
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="px-4 py-10 text-center text-sm text-gray-400">
                    No organizations match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {filtered.map((org) => (
          <div key={org.id} className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <Link href={`/super-admin/organizations/${org.id}`} className="min-w-0">
                <p className="font-semibold text-gray-900 truncate">{org.name}</p>
                <p className="text-xs text-gray-400">{org.slug}</p>
              </Link>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium shrink-0 ${statusColor[org.subscription?.status ?? ""] ?? "bg-gray-100 text-gray-400"}`}>
                {org.subscription?.status ?? "No sub"}
              </span>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
              <span>{org._count.users} users</span>
              <span>{org._count.leads} leads</span>
              <span className={org.isActive ? "text-green-600" : "text-red-500"}>
                {org.isActive ? "Active" : "Inactive"}
              </span>
              {org.subscription?.trialEndsAt && (
                <span>Trial ends {formatDate(org.subscription.trialEndsAt)}</span>
              )}
            </div>
            <div className="flex gap-2">
              <select
                value={org.subscription?.plan?.name ?? ""}
                onChange={(e) => {
                  const plan = plans.find((p) => p.name === e.target.value);
                  if (plan) updateOrg(org.id, { planId: plan.id });
                }}
                disabled={saving === org.id}
                className="flex-1 text-xs border border-gray-200 rounded px-2 py-1.5 bg-white"
              >
                {!org.subscription && <option value="">No plan</option>}
                {plans.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}
              </select>
              <button
                onClick={() => updateOrg(org.id, { isActive: !org.isActive })}
                disabled={saving === org.id}
                className={`text-xs px-3 py-1.5 rounded font-medium ${
                  org.isActive ? "bg-red-50 text-red-600" : "bg-green-50 text-green-600"
                } disabled:opacity-50`}
              >
                {saving === org.id ? "…" : org.isActive ? "Deactivate" : "Activate"}
              </button>
              <button
                onClick={() => deleteOrg(org.id, org.name)}
                disabled={deleting === org.id}
                className="p-1.5 text-gray-300 hover:text-red-500 border border-gray-200 rounded"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
              <Link
                href={`/super-admin/organizations/${org.id}`}
                className="p-1.5 text-gray-400 hover:text-blue-500 border border-gray-200 rounded"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-10 text-sm text-gray-400">No organizations match the current filters.</div>
        )}
      </div>
    </div>
  );
}
