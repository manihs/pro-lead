"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Users, Trash2, Download, UserPlus, X } from "lucide-react";
import { formatDate } from "@/lib/utils";

type Lead = {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  status: { name: string; color: string } | null;
  label: { name: string; color: string } | null;
  score: number;
};

type Group = {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  members: { lead: Lead; addedAt: string }[];
};

export default function GroupDetail({ groupId }: { groupId: string }) {
  const [group, setGroup] = useState<Group | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);

  const fetchGroup = async () => {
    const res = await fetch(`/api/groups/${groupId}`);
    if (res.ok) setGroup(await res.json());
  };

  useEffect(() => { fetchGroup(); }, [groupId]);

  async function removeLead(leadId: string) {
    setRemoving(leadId);
    await fetch(`/api/groups/${groupId}/members`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leadId }),
    });
    await fetchGroup();
    setRemoving(null);
  }

  function exportGroup() {
    if (!group) return;
    const headers = ["First Name", "Last Name", "Email", "Phone", "Company", "Status", "Score"];
    const rows = group.members.map((m) => [
      m.lead.firstName, m.lead.lastName, m.lead.email ?? "",
      m.lead.phone ?? "", m.lead.company ?? "",
      m.lead.status?.name ?? "", String(m.lead.score),
    ]);
    const csv = [headers, ...rows]
      .map((row) => row.map((v) => `"${v.replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `group-${group.name.replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (!group) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-5xl">
      <Link href="/leads/groups" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700">
        <ArrowLeft className="w-4 h-4" /> Back to Groups
      </Link>

      <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-gray-900">{group.name}</h1>
            {group.description && <p className="text-gray-500 text-sm mt-1">{group.description}</p>}
            <div className="flex flex-wrap items-center gap-3 mt-2 text-sm text-gray-400">
              <span className="flex items-center gap-1.5">
                <Users className="w-4 h-4" /> {group.members.length} leads
              </span>
              <span>Created {formatDate(group.createdAt)}</span>
            </div>
          </div>
          <button
            onClick={exportGroup}
            className="flex items-center gap-2 px-3 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 shrink-0"
          >
            <Download className="w-4 h-4" /> <span className="hidden sm:inline">Export CSV</span>
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {group.members.length === 0 ? (
          <div className="py-16 text-center">
            <Users className="w-8 h-8 text-gray-300 mx-auto mb-2" />
            <p className="text-gray-400 text-sm">No leads in this group yet.</p>
            <p className="text-xs text-gray-400 mt-1">Add leads from the lead detail page</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
          <table className="w-full text-sm min-w-100">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Name</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Email</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Status</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Score</th>
                <th className="px-4 py-3 text-left font-medium text-gray-600">Added</th>
                <th className="px-4 py-3 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {group.members.map(({ lead, addedAt }) => (
                <tr key={lead.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <Link href={`/leads/${lead.id}`} className="font-medium text-gray-900 hover:text-blue-600">
                      {lead.firstName} {lead.lastName}
                    </Link>
                    {lead.company && <div className="text-xs text-gray-400">{lead.company}</div>}
                  </td>
                  <td className="px-4 py-3 text-gray-500">{lead.email ?? "—"}</td>
                  <td className="px-4 py-3">
                    {lead.status ? (
                      <span
                        className="text-xs font-medium px-2 py-0.5 rounded-full text-white"
                        style={{ backgroundColor: lead.status.color }}
                      >
                        {lead.status.name}
                      </span>
                    ) : "—"}
                  </td>
                  <td className="px-4 py-3 font-semibold text-gray-700">{lead.score}</td>
                  <td className="px-4 py-3 text-gray-400 text-xs">{formatDate(addedAt)}</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => removeLead(lead.id)}
                      disabled={removing === lead.id}
                      className="text-gray-400 hover:text-red-600 disabled:opacity-40"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        )}
      </div>
    </div>
  );
}
