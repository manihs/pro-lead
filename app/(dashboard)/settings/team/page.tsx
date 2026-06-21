"use client";

import { useEffect, useState } from "react";
import { Plus, UserCheck, UserX, Trash2, Pencil, X, Check, Copy, Shield, Users, Briefcase } from "lucide-react";
import { cn } from "@/lib/utils";
import Header from "@/components/layout/header";

type TeamMember = {
  id: string;
  name: string | null;
  email: string;
  role: "ADMIN" | "MANAGER" | "SALES";
  isActive: boolean;
  mustResetPassword: boolean;
  createdAt: string;
};

const ROLE_LABELS: Record<string, string> = {
  ADMIN: "Admin",
  MANAGER: "Manager",
  SALES: "Sales",
};

const ROLE_ICONS: Record<string, React.ElementType> = {
  ADMIN: Shield,
  MANAGER: Briefcase,
  SALES: Users,
};

const ROLE_COLORS: Record<string, string> = {
  ADMIN: "bg-purple-100 text-purple-700",
  MANAGER: "bg-blue-100 text-blue-700",
  SALES: "bg-green-100 text-green-700",
};

type AddForm = {
  name: string;
  email: string;
  role: "ADMIN" | "MANAGER" | "SALES";
  sendInviteEmail: boolean;
};

export default function TeamPage() {
  const [members, setMembers] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [tempPassword, setTempPassword] = useState<{ name: string; email: string; password: string } | null>(null);

  const [form, setForm] = useState<AddForm>({ name: "", email: "", role: "SALES", sendInviteEmail: false });
  const [editForm, setEditForm] = useState<{ name: string; role: "ADMIN" | "MANAGER" | "SALES" }>({ name: "", role: "SALES" });

  const fetchMembers = async () => {
    const res = await fetch("/api/team");
    if (res.ok) setMembers(await res.json());
    setLoading(false);
  };

  useEffect(() => { fetchMembers(); }, []);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");

    const res = await fetch("/api/team", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    const data = await res.json();
    if (!res.ok) {
      setError(data.error ?? "Failed to add member");
    } else {
      if (!form.sendInviteEmail && data.tempPassword) {
        setTempPassword({ name: form.name, email: form.email, password: data.tempPassword });
      }
      setShowForm(false);
      setForm({ name: "", email: "", role: "SALES", sendInviteEmail: false });
      fetchMembers();
    }
    setSaving(false);
  }

  async function handleEdit(id: string) {
    setSaving(true);
    setError("");

    const res = await fetch(`/api/team/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editForm),
    });

    if (!res.ok) {
      const data = await res.json();
      setError(data.error ?? "Failed to update");
    } else {
      setEditId(null);
      fetchMembers();
    }
    setSaving(false);
  }

  async function toggleActive(member: TeamMember) {
    await fetch(`/api/team/${member.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !member.isActive }),
    });
    fetchMembers();
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Delete ${name ?? "this user"}? This cannot be undone.`)) return;
    await fetch(`/api/team/${id}`, { method: "DELETE" });
    fetchMembers();
  }

  const inputCls = "w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";
  const labelCls = "block text-xs font-medium text-gray-600 mb-1";

  return (
    <div className="flex flex-col h-full">
      <Header title="Team Management" />
      <div className="flex-1 p-4 sm:p-6 max-w-4xl space-y-4 sm:space-y-6">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-gray-500">Add and manage team members and their roles</p>
        <button
          onClick={() => { setShowForm(true); setEditId(null); setError(""); }}
          className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 shrink-0"
        >
          <Plus className="w-4 h-4" /> <span className="hidden sm:inline">Add Team Member</span><span className="sm:hidden">Add</span>
        </button>
      </div>

      {/* Temp password modal */}
      {tempPassword && (
        <div className="bg-yellow-50 border border-yellow-300 rounded-xl p-4 space-y-2">
          <p className="text-sm font-semibold text-yellow-800">
            Team member added — share these credentials securely
          </p>
          <p className="text-sm text-yellow-700">
            <strong>{tempPassword.name}</strong> ({tempPassword.email})
          </p>
          <div className="flex items-center gap-2">
            <code className="bg-white border border-yellow-200 rounded px-3 py-1 text-sm font-mono text-gray-800">
              {tempPassword.password}
            </code>
            <button
              onClick={() => navigator.clipboard.writeText(tempPassword.password)}
              className="text-yellow-600 hover:text-yellow-800"
              title="Copy password"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-yellow-600">They will be prompted to change this on first login.</p>
          <button
            onClick={() => setTempPassword(null)}
            className="text-xs text-yellow-600 underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Add form */}
      {showForm && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-5 space-y-4">
          <h3 className="font-semibold text-gray-800 text-sm">Add Team Member</h3>
          <form onSubmit={handleAdd} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={labelCls}>Full Name *</label>
                <input
                  type="text"
                  required
                  className={inputCls}
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="Jane Smith"
                />
              </div>
              <div>
                <label className={labelCls}>Email *</label>
                <input
                  type="email"
                  required
                  className={inputCls}
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="jane@company.com"
                />
              </div>
            </div>
            <div>
              <label className={labelCls}>Role *</label>
              <select
                className={inputCls}
                value={form.role}
                onChange={(e) => setForm((f) => ({ ...f, role: e.target.value as AddForm["role"] }))}
              >
                <option value="SALES">Sales</option>
                <option value="MANAGER">Manager</option>
                <option value="ADMIN">Admin</option>
              </select>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.sendInviteEmail}
                onChange={(e) => setForm((f) => ({ ...f, sendInviteEmail: e.target.checked }))}
                className="rounded border-gray-300 text-blue-600"
              />
              <span className="text-sm text-gray-700">Send password setup email to user</span>
            </label>
            {!form.sendInviteEmail && (
              <p className="text-xs text-gray-500">
                A temporary password will be generated — copy and share it securely.
              </p>
            )}

            {error && (
              <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>
            )}

            <div className="flex gap-2">
              <button
                type="submit"
                disabled={saving}
                className="flex items-center gap-1.5 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
              >
                <Check className="w-3.5 h-3.5" /> {saving ? "Adding…" : "Add Member"}
              </button>
              <button
                type="button"
                onClick={() => { setShowForm(false); setError(""); }}
                className="flex items-center gap-1.5 px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
              >
                <X className="w-3.5 h-3.5" /> Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Members list */}
      {loading ? (
        <div className="space-y-2">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-16 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 divide-y divide-gray-100">
          {members.length === 0 && (
            <div className="py-12 text-center text-sm text-gray-400">No team members yet</div>
          )}
          {members.map((m) => {
            const RoleIcon = ROLE_ICONS[m.role] ?? Users;
            const isEditing = editId === m.id;

            return (
              <div key={m.id} className={cn("p-3 sm:p-4 flex items-center gap-3", !m.isActive && "opacity-50")}>
                <div className="w-9 h-9 rounded-full bg-gray-100 flex items-center justify-center shrink-0 text-sm font-semibold text-gray-500 uppercase">
                  {(m.name ?? m.email)[0]}
                </div>

                <div className="flex-1 min-w-0">
                  {isEditing ? (
                    <div className="flex items-center gap-2 flex-wrap">
                      <input
                        className="px-2 py-1 border border-gray-300 rounded-lg text-sm w-40 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={editForm.name}
                        onChange={(e) => setEditForm((f) => ({ ...f, name: e.target.value }))}
                      />
                      <select
                        className="px-2 py-1 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        value={editForm.role}
                        onChange={(e) => setEditForm((f) => ({ ...f, role: e.target.value as typeof editForm.role }))}
                      >
                        <option value="SALES">Sales</option>
                        <option value="MANAGER">Manager</option>
                        <option value="ADMIN">Admin</option>
                      </select>
                      <button
                        onClick={() => handleEdit(m.id)}
                        disabled={saving}
                        className="p-1 text-green-600 hover:bg-green-50 rounded"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button onClick={() => setEditId(null)} className="p-1 text-gray-400 hover:bg-gray-50 rounded">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-gray-900">{m.name ?? "—"}</span>
                        {m.mustResetPassword && (
                          <span className="text-xs bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded-full">
                            Pending setup
                          </span>
                        )}
                        {!m.isActive && (
                          <span className="text-xs bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded-full">
                            Inactive
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5">{m.email}</p>
                    </>
                  )}
                </div>

                {!isEditing && (
                  <span className={cn("flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full", ROLE_COLORS[m.role])}>
                    <RoleIcon className="w-3 h-3" />
                    {ROLE_LABELS[m.role]}
                  </span>
                )}

                {!isEditing && (
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      onClick={() => {
                        setEditId(m.id);
                        setEditForm({ name: m.name ?? "", role: m.role });
                        setShowForm(false);
                      }}
                      className="p-1.5 text-gray-400 hover:text-blue-600 rounded-lg hover:bg-blue-50"
                      title="Edit"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => toggleActive(m)}
                      className={cn("p-1.5 rounded-lg", m.isActive ? "text-gray-400 hover:text-orange-600 hover:bg-orange-50" : "text-gray-400 hover:text-green-600 hover:bg-green-50")}
                      title={m.isActive ? "Deactivate" : "Activate"}
                    >
                      {m.isActive ? <UserX className="w-3.5 h-3.5" /> : <UserCheck className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      onClick={() => handleDelete(m.id, m.name ?? m.email)}
                      className="p-1.5 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Role legend */}
      <div className="bg-gray-50 rounded-xl border border-gray-200 p-4">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">Role Permissions</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs text-gray-600">
          <div>
            <div className="flex items-center gap-1 font-semibold text-purple-700 mb-1"><Shield className="w-3.5 h-3.5" /> Admin</div>
            <ul className="space-y-0.5 text-gray-500">
              <li>Full access</li>
              <li>Manage team</li>
              <li>All settings</li>
              <li>All leads</li>
            </ul>
          </div>
          <div>
            <div className="flex items-center gap-1 font-semibold text-blue-700 mb-1"><Briefcase className="w-3.5 h-3.5" /> Manager</div>
            <ul className="space-y-0.5 text-gray-500">
              <li>View all leads</li>
              <li>Assign leads</li>
              <li>Delete leads</li>
              <li>Manage groups</li>
            </ul>
          </div>
          <div>
            <div className="flex items-center gap-1 font-semibold text-green-700 mb-1"><Users className="w-3.5 h-3.5" /> Sales</div>
            <ul className="space-y-0.5 text-gray-500">
              <li>View own leads</li>
              <li>Update leads</li>
              <li>Log interactions</li>
              <li>Schedule follow-ups</li>
            </ul>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
