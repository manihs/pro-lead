"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Users, Trash2, X, Check } from "lucide-react";
import { formatDate } from "@/lib/utils";

type Group = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  _count: { members: number };
};

export default function GroupsList() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchGroups = async () => {
    try {
      const res = await fetch("/api/groups");
      const data = res.ok ? await res.json() : null;
      setGroups(Array.isArray(data) ? data : []);
    } catch {
      setGroups([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchGroups(); }, []);

  async function handleCreate() {
    if (!name.trim()) return;
    setSaving(true);
    await fetch("/api/groups", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, description }),
    });
    setShowForm(false);
    setName("");
    setDescription("");
    setSaving(false);
    fetchGroups();
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this group? Leads will not be deleted.")) return;
    await fetch(`/api/groups/${id}`, { method: "DELETE" });
    fetchGroups();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Groups</h2>
          <p className="text-sm text-gray-500">Organize leads into groups for campaigns or follow-ups</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
        >
          <Plus className="w-4 h-4" /> Create Group
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-blue-200 p-4 space-y-3">
          <h3 className="font-medium text-gray-800">New Group</h3>
          <input
            placeholder="Group name *"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <textarea
            rows={2}
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <div className="flex gap-2">
            <button
              onClick={handleCreate}
              disabled={saving || !name.trim()}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              <Check className="w-3.5 h-3.5" /> {saving ? "Creating…" : "Create"}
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

      {loading ? (
        <div className="grid grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 p-5 animate-pulse">
              <div className="h-4 bg-gray-100 rounded w-3/4 mb-2" />
              <div className="h-3 bg-gray-100 rounded w-1/2" />
            </div>
          ))}
        </div>
      ) : groups.length === 0 ? (
        <div className="bg-white rounded-xl border border-dashed border-gray-300 p-16 text-center">
          <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">No groups yet</p>
          <p className="text-sm text-gray-400 mt-1">Create a group to organize leads for campaigns</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {groups.map((group) => (
            <div key={group.id} className="bg-white rounded-xl border border-gray-200 p-5 hover:shadow-sm transition-shadow">
              <div className="flex items-start justify-between">
                <Link href={`/leads/groups/${group.id}`} className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 hover:text-blue-600 truncate">{group.name}</h3>
                  {group.description && (
                    <p className="text-sm text-gray-500 mt-1 line-clamp-2">{group.description}</p>
                  )}
                </Link>
                <button
                  onClick={() => handleDelete(group.id)}
                  className="text-gray-400 hover:text-red-600 ml-2 shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
                <span className="flex items-center gap-1.5 text-sm text-gray-500">
                  <Users className="w-4 h-4" />
                  {group._count.members} lead{group._count.members !== 1 ? "s" : ""}
                </span>
                <span className="text-xs text-gray-400">{formatDate(group.createdAt)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
