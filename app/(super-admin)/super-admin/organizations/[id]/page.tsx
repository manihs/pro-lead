"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft, Save, Trash2, CheckCircle, XCircle,
  Users, BarChart2, Shield, RefreshCw,
} from "lucide-react";
import { formatDate } from "@/lib/utils";

type Plan = { id: string; name: string; price: number; maxUsers: number; maxLeads: number };

type OrgUser = {
  id: string; name: string; email: string; role: string;
  isActive: boolean; mustResetPassword: boolean; createdAt: string;
};

type OrgDetail = {
  id: string;
  name: string;
  slug: string;
  isActive: boolean;
  createdAt: string;
  subscription: {
    id: string;
    status: string;
    planId: string;
    plan: Plan;
    trialEndsAt: string | null;
    startsAt: string;
    endsAt: string | null;
    notes: string | null;
  } | null;
  users: OrgUser[];
  _count: { users: number; leads: number; leadGroups: number; leadSources: number };
};

const STATUS_OPTIONS = ["TRIAL", "ACTIVE", "INACTIVE", "EXPIRED"] as const;
const roleColor: Record<string, string> = {
  ADMIN: "bg-purple-100 text-purple-700",
  MANAGER: "bg-blue-100 text-blue-700",
  SALES: "bg-green-100 text-green-700",
};
const statusColor: Record<string, string> = {
  TRIAL: "bg-yellow-100 text-yellow-700",
  ACTIVE: "bg-green-100 text-green-700",
  INACTIVE: "bg-gray-100 text-gray-500",
  EXPIRED: "bg-red-100 text-red-700",
};

export default function OrgDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const router = useRouter();

  const [org, setOrg] = useState<OrgDetail | null>(null);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);

  // Editable fields
  const [nameEdit, setNameEdit] = useState(false);
  const [nameValue, setNameValue] = useState("");
  const [savingName, setSavingName] = useState(false);

  const [subForm, setSubForm] = useState({
    planId: "",
    status: "" as typeof STATUS_OPTIONS[number] | "",
    trialEndsAt: "",
    notes: "",
  });
  const [savingSub, setSavingSub] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [togglingUser, setTogglingUser] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      fetch(`/api/super-admin/organizations/${id}`).then((r) => (r.ok ? r.json() : null)),
      fetch("/api/super-admin/plans").then((r) => (r.ok ? r.json() : null)),
    ]).then(([o, p]) => {
      if (o && !o.error) {
        setOrg(o);
        setNameValue(o.name ?? "");
        if (o.subscription) {
          setSubForm({
            planId: o.subscription.planId ?? "",
            status: o.subscription.status ?? "",
            trialEndsAt: o.subscription.trialEndsAt
              ? o.subscription.trialEndsAt.split("T")[0]
              : "",
            notes: o.subscription.notes ?? "",
          });
        }
      }
      setPlans(Array.isArray(p) ? p : []);
    }).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  async function saveName() {
    if (!nameValue.trim() || !org) return;
    setSavingName(true);
    const res = await fetch(`/api/super-admin/organizations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: nameValue.trim() }),
    });
    if (res.ok) {
      const updated = await res.json();
      setOrg(updated);
      setNameEdit(false);
    }
    setSavingName(false);
  }

  async function toggleActive() {
    if (!org) return;
    const res = await fetch(`/api/super-admin/organizations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !org.isActive }),
    });
    if (res.ok) setOrg(await res.json());
  }

  async function saveSubscription() {
    setSavingSub(true);
    const body: Record<string, unknown> = {
      planId: subForm.planId || undefined,
      subscriptionStatus: subForm.status || undefined,
      notes: subForm.notes,
      trialEndsAt: subForm.trialEndsAt ? new Date(subForm.trialEndsAt).toISOString() : null,
    };
    const res = await fetch(`/api/super-admin/organizations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const updated = await res.json();
      setOrg(updated);
    }
    setSavingSub(false);
  }

  async function toggleUser(userId: string, isActive: boolean) {
    setTogglingUser(userId);
    const res = await fetch(`/api/super-admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !isActive }),
    });
    if (res.ok) {
      setOrg((prev) =>
        prev
          ? {
              ...prev,
              users: prev.users.map((u) =>
                u.id === userId ? { ...u, isActive: !isActive } : u
              ),
            }
          : prev
      );
    }
    setTogglingUser(null);
  }

  async function deleteOrg() {
    if (!org) return;
    if (!confirm(`Permanently delete "${org.name}" and ALL its data? This cannot be undone.`)) return;
    setDeleting(true);
    const res = await fetch(`/api/super-admin/organizations/${id}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/super-admin/organizations");
    } else {
      alert("Delete failed.");
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="p-4 sm:p-6 space-y-4">
        <div className="h-6 w-32 bg-gray-100 rounded animate-pulse" />
        <div className="h-32 bg-gray-100 rounded-xl animate-pulse" />
        <div className="h-48 bg-gray-100 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (!org) {
    return (
      <div className="p-6">
        <p className="text-gray-500">Organization not found.</p>
        <Link href="/super-admin/organizations" className="text-blue-600 text-sm mt-2 inline-block">← Back to list</Link>
      </div>
    );
  }

  const plan = plans.find((p) => p.id === (subForm.planId || org.subscription?.planId));

  return (
    <div className="p-4 sm:p-6 space-y-5 max-w-4xl">
      {/* Back */}
      <Link href="/super-admin/organizations" className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-700">
        <ArrowLeft className="w-4 h-4" /> Organizations
      </Link>

      {/* Org header */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="flex-1 min-w-0 space-y-1">
            {nameEdit ? (
              <div className="flex items-center gap-2">
                <input
                  value={nameValue}
                  onChange={(e) => setNameValue(e.target.value)}
                  className="border border-gray-300 rounded-lg px-3 py-1.5 text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500 w-full max-w-sm"
                  autoFocus
                  onKeyDown={(e) => e.key === "Enter" && saveName()}
                />
                <button onClick={saveName} disabled={savingName} className="text-green-600 hover:text-green-700 disabled:opacity-50">
                  <Save className="w-4 h-4" />
                </button>
                <button onClick={() => { setNameEdit(false); setNameValue(org.name); }} className="text-gray-400 hover:text-gray-600">
                  <XCircle className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setNameEdit(true)}
                className="text-xl font-bold text-gray-900 hover:text-blue-600 transition-colors text-left"
                title="Click to edit name"
              >
                {org.name}
              </button>
            )}
            <div className="flex items-center gap-3 text-sm text-gray-400">
              <span className="font-mono text-xs bg-gray-100 px-2 py-0.5 rounded">{org.slug}</span>
              <span>Created {formatDate(org.createdAt)}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={toggleActive}
              className={`flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium transition-colors ${
                org.isActive
                  ? "bg-green-50 text-green-600 hover:bg-red-50 hover:text-red-600"
                  : "bg-red-50 text-red-500 hover:bg-green-50 hover:text-green-600"
              }`}
            >
              {org.isActive ? <CheckCircle className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
              {org.isActive ? "Active" : "Inactive"}
            </button>
            <button
              onClick={deleteOrg}
              disabled={deleting}
              className="flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg font-medium bg-red-50 text-red-600 hover:bg-red-100 disabled:opacity-50 transition-colors"
            >
              {deleting ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
              Delete
            </button>
          </div>
        </div>

        {/* Quick stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <QuickStat icon={Users} label="Users" value={org._count.users} sub={plan ? `/ ${plan.maxUsers}` : ""} />
          <QuickStat icon={BarChart2} label="Leads" value={org._count.leads} sub={plan ? `/ ${plan.maxLeads.toLocaleString()}` : ""} />
          <QuickStat icon={Shield} label="Groups" value={org._count.leadGroups} />
          <QuickStat icon={Shield} label="Sources" value={org._count.leadSources} />
        </div>
      </div>

      {/* Subscription management */}
      <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
        <h2 className="font-semibold text-gray-900">Subscription</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Plan</label>
            <select
              value={subForm.planId}
              onChange={(e) => setSubForm({ ...subForm, planId: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Select plan…</option>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} (${p.price}/mo · {p.maxUsers} users · {p.maxLeads.toLocaleString()} leads)
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Status</label>
            <select
              value={subForm.status}
              onChange={(e) => setSubForm({ ...subForm, status: e.target.value as typeof STATUS_OPTIONS[number] })}
              className={`w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${statusColor[subForm.status] ?? ""}`}
            >
              <option value="">Select status…</option>
              {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Trial Ends</label>
            <input
              type="date"
              value={subForm.trialEndsAt}
              onChange={(e) => setSubForm({ ...subForm, trialEndsAt: e.target.value })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Subscription Start</label>
            <p className="text-sm text-gray-600 px-3 py-2">
              {org.subscription?.startsAt ? formatDate(org.subscription.startsAt) : "—"}
            </p>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-gray-700 mb-1">Internal Notes</label>
            <textarea
              value={subForm.notes}
              onChange={(e) => setSubForm({ ...subForm, notes: e.target.value })}
              rows={2}
              placeholder="Notes visible only to super admin…"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            onClick={saveSubscription}
            disabled={savingSub}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {savingSub ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {savingSub ? "Saving…" : "Save Subscription"}
          </button>
        </div>
      </div>

      {/* Team */}
      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Team ({org.users.length})</h2>
        </div>
        {org.users.length === 0 ? (
          <p className="px-5 py-8 text-sm text-gray-400 text-center">No users in this organization.</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {org.users.map((u) => (
              <div key={u.id} className="px-5 py-3 flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium text-gray-900 truncate">{u.name}</p>
                    <span className={`text-xs px-1.5 py-0.5 rounded font-medium ${roleColor[u.role] ?? "bg-gray-100 text-gray-600"}`}>
                      {u.role}
                    </span>
                    {u.mustResetPassword && (
                      <span className="text-xs px-1.5 py-0.5 rounded bg-orange-100 text-orange-600">Must reset pw</span>
                    )}
                    {!u.isActive && (
                      <span className="text-xs px-1.5 py-0.5 rounded bg-red-100 text-red-600">Inactive</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 truncate">{u.email} · Joined {formatDate(u.createdAt)}</p>
                </div>
                <button
                  onClick={() => toggleUser(u.id, u.isActive)}
                  disabled={togglingUser === u.id}
                  className={`shrink-0 text-xs px-3 py-1.5 rounded-lg font-medium transition-colors disabled:opacity-50 ${
                    u.isActive
                      ? "bg-red-50 text-red-600 hover:bg-red-100"
                      : "bg-green-50 text-green-600 hover:bg-green-100"
                  }`}
                >
                  {togglingUser === u.id ? "…" : u.isActive ? "Deactivate" : "Activate"}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function QuickStat({
  icon: Icon, label, value, sub,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  sub?: string;
}) {
  return (
    <div className="bg-gray-50 rounded-lg p-3">
      <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1">
        <Icon className="w-3.5 h-3.5" /> {label}
      </div>
      <p className="text-lg font-bold text-gray-900">
        {value.toLocaleString()}{sub && <span className="text-sm font-normal text-gray-400"> {sub}</span>}
      </p>
    </div>
  );
}
