"use client";

import { useEffect, useState, useMemo } from "react";
import { Search, CheckCircle, XCircle } from "lucide-react";
import Link from "next/link";
import { formatDate } from "@/lib/utils";

type User = {
  id: string;
  name: string;
  email: string;
  role: string;
  isActive: boolean;
  mustResetPassword: boolean;
  createdAt: string;
  organization: { id: string; name: string } | null;
};

const roleColor: Record<string, string> = {
  ADMIN: "bg-purple-100 text-purple-700",
  MANAGER: "bg-blue-100 text-blue-700",
  SALES: "bg-green-100 text-green-700",
};

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [filterRole, setFilterRole] = useState("all");
  const [filterActive, setFilterActive] = useState<"all" | "active" | "inactive">("all");

  useEffect(() => {
    fetch("/api/super-admin/users")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => setUsers(Array.isArray(data) ? data : []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    return users.filter((u) => {
      if (search && !u.name?.toLowerCase().includes(search.toLowerCase()) && !u.email.toLowerCase().includes(search.toLowerCase())) return false;
      if (filterRole !== "all" && u.role !== filterRole) return false;
      if (filterActive === "active" && !u.isActive) return false;
      if (filterActive === "inactive" && u.isActive) return false;
      return true;
    });
  }, [users, search, filterRole, filterActive]);

  async function toggleActive(userId: string, isActive: boolean) {
    setToggling(userId);
    const res = await fetch(`/api/super-admin/users/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !isActive }),
    });
    if (res.ok) {
      setUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, isActive: !isActive } : u)));
    }
    setToggling(null);
  }

  if (loading) {
    return (
      <div className="p-4 sm:p-6 space-y-3">
        <div className="h-8 w-40 bg-gray-100 rounded animate-pulse" />
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-14 bg-gray-100 rounded-xl animate-pulse" />
        ))}
      </div>
    );
  }

  const activeCount = users.filter((u) => u.isActive).length;

  return (
    <div className="p-4 sm:p-6 space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">All Users</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          {users.length} total · {activeCount} active · {filtered.length} shown
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white border border-gray-200 rounded-xl p-4 space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email…"
            className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {(["all", "active", "inactive"] as const).map((v) => (
            <button
              key={v}
              onClick={() => setFilterActive(v)}
              className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                filterActive === v ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {v === "all" ? "All" : v === "active" ? "Active" : "Inactive"}
            </button>
          ))}
          <div className="w-px bg-gray-200 self-stretch" />
          <select
            value={filterRole}
            onChange={(e) => setFilterRole(e.target.value)}
            className="text-xs border border-gray-200 rounded-lg px-2 py-1 bg-white"
          >
            <option value="all">All roles</option>
            <option value="ADMIN">Admin</option>
            <option value="MANAGER">Manager</option>
            <option value="SALES">Sales</option>
          </select>
          {(search || filterRole !== "all" || filterActive !== "all") && (
            <button
              onClick={() => { setSearch(""); setFilterRole("all"); setFilterActive("all"); }}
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
                <th className="text-left px-4 py-3 font-medium text-gray-600">User</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Organization</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Role</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Joined</th>
                <th className="text-left px-4 py-3 font-medium text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map((user) => (
                <tr key={user.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900">{user.name}</p>
                    <p className="text-xs text-gray-400">{user.email}</p>
                    {user.mustResetPassword && (
                      <span className="text-xs bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded">Must reset pw</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    {user.organization ? (
                      <Link
                        href={`/super-admin/organizations/${user.organization.id}`}
                        className="text-blue-600 hover:text-blue-800 text-sm"
                      >
                        {user.organization.name}
                      </Link>
                    ) : (
                      <span className="text-gray-300 text-sm">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded font-medium ${roleColor[user.role] ?? "bg-gray-100 text-gray-600"}`}>
                      {user.role}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {user.isActive ? (
                      <span className="flex items-center gap-1 text-green-600 text-xs font-medium">
                        <CheckCircle className="w-3.5 h-3.5" /> Active
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-red-500 text-xs font-medium">
                        <XCircle className="w-3.5 h-3.5" /> Inactive
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-gray-500 text-xs">{formatDate(user.createdAt)}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleActive(user.id, user.isActive)}
                      disabled={toggling === user.id}
                      className={`text-xs px-3 py-1.5 rounded font-medium transition-colors disabled:opacity-50 ${
                        user.isActive
                          ? "bg-red-50 text-red-600 hover:bg-red-100"
                          : "bg-green-50 text-green-600 hover:bg-green-100"
                      }`}
                    >
                      {toggling === user.id ? "…" : user.isActive ? "Deactivate" : "Activate"}
                    </button>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-sm text-gray-400">
                    No users match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {filtered.map((user) => (
          <div key={user.id} className="bg-white border border-gray-200 rounded-xl p-4 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold text-gray-900 truncate">{user.name}</p>
                <p className="text-xs text-gray-400 truncate">{user.email}</p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded font-medium shrink-0 ${roleColor[user.role] ?? "bg-gray-100"}`}>
                {user.role}
              </span>
            </div>
            <div className="flex items-center gap-3 text-xs text-gray-500 flex-wrap">
              {user.organization && (
                <Link href={`/super-admin/organizations/${user.organization.id}`} className="text-blue-600">
                  {user.organization.name}
                </Link>
              )}
              <span>{formatDate(user.createdAt)}</span>
              <span className={user.isActive ? "text-green-600" : "text-red-500"}>
                {user.isActive ? "Active" : "Inactive"}
              </span>
            </div>
            <button
              onClick={() => toggleActive(user.id, user.isActive)}
              disabled={toggling === user.id}
              className={`w-full text-xs py-1.5 rounded font-medium transition-colors disabled:opacity-50 ${
                user.isActive ? "bg-red-50 text-red-600" : "bg-green-50 text-green-600"
              }`}
            >
              {toggling === user.id ? "…" : user.isActive ? "Deactivate User" : "Activate User"}
            </button>
          </div>
        ))}
        {filtered.length === 0 && (
          <div className="text-center py-10 text-sm text-gray-400">No users match the current filters.</div>
        )}
      </div>
    </div>
  );
}
