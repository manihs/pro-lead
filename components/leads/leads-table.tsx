"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  Search, Plus, Upload, Download, ChevronUp, ChevronDown,
  ChevronsUpDown, Trash2, Users, Filter, X, Phone, Mail, Building,
} from "lucide-react";
import { cn, formatDate, getScoreColor } from "@/lib/utils";

type Lead = {
  id: string;
  firstName: string;
  lastName: string;
  email: string | null;
  phone: string | null;
  company: string | null;
  score: number;
  source: { name: string } | null;
  status: { name: string; color: string } | null;
  label: { name: string; color: string } | null;
  assignedTo: { name: string | null; email: string } | null;
  createdAt: string;
};

type Filters = {
  search: string;
  sourceId: string;
  statusId: string;
  labelId: string;
  sortBy: string;
  sortDir: "asc" | "desc";
};

type Option = { id: string; name: string; color?: string };

export default function LeadsTable() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filters, setFilters] = useState<Filters>({
    search: "", sourceId: "", statusId: "", labelId: "",
    sortBy: "createdAt", sortDir: "desc",
  });
  const [sources, setSources] = useState<Option[]>([]);
  const [statuses, setStatuses] = useState<Option[]>([]);
  const [labels, setLabels] = useState<Option[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/settings/sources").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/settings/statuses").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/settings/labels").then((r) => (r.ok ? r.json() : null)),
    ]).then(([s, st, l]) => {
      setSources(Array.isArray(s) ? s : []);
      setStatuses(Array.isArray(st) ? st : []);
      setLabels(Array.isArray(l) ? l : []);
    }).catch(() => {});
  }, []);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
      ...(filters.search && { search: filters.search }),
      ...(filters.sourceId && { sourceId: filters.sourceId }),
      ...(filters.statusId && { statusId: filters.statusId }),
      ...(filters.labelId && { labelId: filters.labelId }),
      sortBy: filters.sortBy,
      sortDir: filters.sortDir,
    });
    try {
      const res = await fetch(`/api/leads?${params}`);
      const data = res.ok ? await res.json() : {};
      setLeads(Array.isArray(data.leads) ? data.leads : []);
      setTotal(data.total ?? 0);
      setTotalPages(data.totalPages ?? 1);
    } catch {
      setLeads([]);
    } finally {
      setLoading(false);
    }
  }, [page, limit, filters]);

  useEffect(() => { fetchLeads(); }, [fetchLeads]);

  function toggleSort(col: string) {
    setFilters((f) => ({
      ...f,
      sortBy: col,
      sortDir: f.sortBy === col && f.sortDir === "asc" ? "desc" : "asc",
    }));
  }

  function toggleSelect(id: string) {
    setSelected((s) => {
      const n = new Set(s);
      n.has(id) ? n.delete(id) : n.add(id);
      return n;
    });
  }

  function toggleAll() {
    setSelected(selected.size === leads.length ? new Set() : new Set(leads.map((l) => l.id)));
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this lead?")) return;
    await fetch(`/api/leads/${id}`, { method: "DELETE" });
    fetchLeads();
  }

  async function handleExport() {
    const ids = selected.size > 0 ? [...selected].join(",") : "";
    const url = `/api/leads/export${ids ? `?ids=${ids}` : ""}`;
    window.open(url, "_blank");
  }

  const SortIcon = ({ col }: { col: string }) => {
    if (filters.sortBy !== col) return <ChevronsUpDown className="w-3 h-3 text-gray-400" />;
    return filters.sortDir === "asc"
      ? <ChevronUp className="w-3 h-3 text-blue-500" />
      : <ChevronDown className="w-3 h-3 text-blue-500" />;
  };

  const ThBtn = ({ col, label }: { col: string; label: string }) => (
    <button
      onClick={() => toggleSort(col)}
      className="flex items-center gap-1 font-medium text-gray-600 hover:text-gray-900 whitespace-nowrap"
    >
      {label} <SortIcon col={col} />
    </button>
  );

  const activeFilterCount = [filters.sourceId, filters.statusId, filters.labelId].filter(Boolean).length;

  return (
    <div className="space-y-3">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search leads…"
            value={filters.search}
            onChange={(e) => { setFilters((f) => ({ ...f, search: e.target.value })); setPage(1); }}
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setShowFilters((v) => !v)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-2 text-sm border rounded-lg transition-colors",
              showFilters ? "border-blue-500 text-blue-600 bg-blue-50" : "border-gray-300 text-gray-600 hover:bg-gray-50"
            )}
          >
            <Filter className="w-4 h-4" />
            <span className="hidden sm:inline">Filters</span>
            {activeFilterCount > 0 && (
              <span className="bg-blue-600 text-white text-xs rounded-full px-1.5">{activeFilterCount}</span>
            )}
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 px-3 py-2 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50"
          >
            <Download className="w-4 h-4" />
            <span className="hidden sm:inline">Export{selected.size > 0 ? ` (${selected.size})` : ""}</span>
          </button>
          <Link
            href="/leads/upload"
            className="flex items-center gap-1.5 px-3 py-2 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50"
          >
            <Upload className="w-4 h-4" />
            <span className="hidden sm:inline">Bulk Upload</span>
          </Link>
          <Link
            href="/leads/new"
            className="flex items-center gap-1.5 px-3 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" />
            <span>Add Lead</span>
          </Link>
        </div>
      </div>

      {/* Filter panel */}
      {showFilters && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 bg-gray-50 rounded-lg border border-gray-200">
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1">Source</label>
            <select
              value={filters.sourceId}
              onChange={(e) => { setFilters((f) => ({ ...f, sourceId: e.target.value })); setPage(1); }}
              className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Sources</option>
              {sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1">Status</label>
            <select
              value={filters.statusId}
              onChange={(e) => { setFilters((f) => ({ ...f, statusId: e.target.value })); setPage(1); }}
              className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Statuses</option>
              {statuses.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs font-medium text-gray-600 block mb-1">Label</label>
            <select
              value={filters.labelId}
              onChange={(e) => { setFilters((f) => ({ ...f, labelId: e.target.value })); setPage(1); }}
              className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Labels</option>
              {labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          {activeFilterCount > 0 && (
            <div className="sm:col-span-3 flex justify-end">
              <button
                onClick={() => setFilters((f) => ({ ...f, sourceId: "", statusId: "", labelId: "" }))}
                className="flex items-center gap-1 text-sm text-red-600 hover:text-red-700"
              >
                <X className="w-4 h-4" /> Clear filters
              </button>
            </div>
          )}
        </div>
      )}

      {/* Stats bar */}
      <div className="flex items-center justify-between text-sm text-gray-500">
        <span>{total} lead{total !== 1 ? "s" : ""}{selected.size > 0 && ` · ${selected.size} selected`}</span>
        <div className="flex items-center gap-2">
          <span className="hidden sm:inline">Rows:</span>
          <select
            value={limit}
            onChange={(e) => { setLimit(Number(e.target.value)); setPage(1); }}
            className="text-sm border border-gray-300 rounded px-2 py-1"
          >
            {[25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </div>
      </div>

      {/* Desktop table */}
      <div className="hidden md:block bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    checked={leads.length > 0 && selected.size === leads.length}
                    onChange={toggleAll}
                    className="rounded border-gray-300 text-blue-600"
                  />
                </th>
                <th className="px-4 py-3 text-left"><ThBtn col="firstName" label="Name" /></th>
                <th className="px-4 py-3 text-left"><ThBtn col="email" label="Email" /></th>
                <th className="px-4 py-3 text-left"><ThBtn col="phone" label="Phone" /></th>
                <th className="px-4 py-3 text-left">Source</th>
                <th className="px-4 py-3 text-left">Status</th>
                <th className="px-4 py-3 text-left">Label</th>
                <th className="px-4 py-3 text-left"><ThBtn col="score" label="Score" /></th>
                <th className="px-4 py-3 text-left">Assigned</th>
                <th className="px-4 py-3 text-left"><ThBtn col="createdAt" label="Created" /></th>
                <th className="px-4 py-3 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 11 }).map((_, j) => (
                      <td key={j} className="px-4 py-3">
                        <div className="h-4 bg-gray-100 rounded animate-pulse w-20" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : leads.length === 0 ? (
                <tr>
                  <td colSpan={11} className="text-center py-16 text-gray-400">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    No leads found
                  </td>
                </tr>
              ) : (
                leads.map((lead) => (
                  <tr key={lead.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <input
                        type="checkbox"
                        checked={selected.has(lead.id)}
                        onChange={() => toggleSelect(lead.id)}
                        onClick={(e) => e.stopPropagation()}
                        className="rounded border-gray-300 text-blue-600"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <Link href={`/leads/${lead.id}`} className="font-medium text-gray-900 hover:text-blue-600">
                        {lead.firstName} {lead.lastName}
                      </Link>
                      {lead.company && <div className="text-xs text-gray-400">{lead.company}</div>}
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{lead.email ?? "—"}</td>
                    <td className="px-4 py-3 text-gray-600 text-xs">{lead.phone ?? "—"}</td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{lead.source?.name ?? "—"}</td>
                    <td className="px-4 py-3">
                      {lead.status ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium text-white" style={{ backgroundColor: lead.status.color }}>
                          {lead.status.name}
                        </span>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      {lead.label ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium" style={{ backgroundColor: lead.label.color + "20", color: lead.label.color }}>
                          {lead.label.name}
                        </span>
                      ) : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", getScoreColor(lead.score))}>{lead.score}</span>
                    </td>
                    <td className="px-4 py-3 text-gray-500 text-xs">{lead.assignedTo?.name ?? lead.assignedTo?.email ?? "—"}</td>
                    <td className="px-4 py-3 text-gray-400 text-xs">{formatDate(lead.createdAt)}</td>
                    <td className="px-4 py-3">
                      <button onClick={() => handleDelete(lead.id)} className="text-gray-400 hover:text-red-600 transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t border-gray-200 bg-gray-50">
            <span className="text-sm text-gray-500">Page {page} of {totalPages}</span>
            <div className="flex items-center gap-1">
              <button onClick={() => setPage(1)} disabled={page === 1} className="px-2 py-1 text-sm border border-gray-300 rounded disabled:opacity-40 hover:bg-white">«</button>
              <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-1 text-sm border border-gray-300 rounded disabled:opacity-40 hover:bg-white">Prev</button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const p = Math.max(1, Math.min(totalPages - 4, page - 2)) + i;
                return (
                  <button key={p} onClick={() => setPage(p)} className={cn("px-3 py-1 text-sm border rounded", p === page ? "bg-blue-600 text-white border-blue-600" : "border-gray-300 hover:bg-white")}>{p}</button>
                );
              })}
              <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3 py-1 text-sm border border-gray-300 rounded disabled:opacity-40 hover:bg-white">Next</button>
              <button onClick={() => setPage(totalPages)} disabled={page === totalPages} className="px-2 py-1 text-sm border border-gray-300 rounded disabled:opacity-40 hover:bg-white">»</button>
            </div>
          </div>
        )}
      </div>

      {/* Mobile card list */}
      <div className="md:hidden space-y-2">
        {loading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 p-4 animate-pulse">
              <div className="h-4 bg-gray-100 rounded w-1/2 mb-2" />
              <div className="h-3 bg-gray-100 rounded w-3/4" />
            </div>
          ))
        ) : leads.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-gray-200 py-12 text-center text-sm text-gray-400">
            <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
            No leads found
          </div>
        ) : (
          <>
            {leads.map((lead) => (
              <Link key={lead.id} href={`/leads/${lead.id}`} className="block bg-white rounded-xl border border-gray-200 p-4 hover:shadow-sm transition-shadow">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-semibold text-gray-900 text-sm">{lead.firstName} {lead.lastName}</p>
                      {lead.status && (
                        <span className="text-xs px-2 py-0.5 rounded-full text-white font-medium" style={{ backgroundColor: lead.status.color }}>
                          {lead.status.name}
                        </span>
                      )}
                      {lead.label && (
                        <span className="text-xs px-2 py-0.5 rounded-full font-medium" style={{ backgroundColor: lead.label.color + "20", color: lead.label.color }}>
                          {lead.label.name}
                        </span>
                      )}
                    </div>
                    {lead.company && (
                      <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                        <Building className="w-3 h-3 shrink-0" /> {lead.company}
                      </p>
                    )}
                    <div className="flex flex-wrap gap-3 mt-2 text-xs text-gray-500">
                      {lead.phone && (
                        <span className="flex items-center gap-1"><Phone className="w-3 h-3" /> {lead.phone}</span>
                      )}
                      {lead.email && (
                        <span className="flex items-center gap-1 min-w-0 truncate"><Mail className="w-3 h-3 shrink-0" /> {lead.email}</span>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span className={cn("text-xs font-semibold px-2 py-0.5 rounded-full", getScoreColor(lead.score))}>{lead.score}</span>
                    <span className="text-xs text-gray-400">{formatDate(lead.createdAt)}</span>
                  </div>
                </div>
                {lead.source && (
                  <div className="mt-2 pt-2 border-t border-gray-50 text-xs text-gray-400">
                    Source: {lead.source.name}
                    {lead.assignedTo && <span className="ml-3">Assigned: {lead.assignedTo.name ?? lead.assignedTo.email}</span>}
                  </div>
                )}
              </Link>
            ))}

            {/* Mobile pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-4 py-2 text-sm border border-gray-300 rounded-lg disabled:opacity-40 bg-white">← Prev</button>
                <span className="text-sm text-gray-500">Page {page} / {totalPages}</span>
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-4 py-2 text-sm border border-gray-300 rounded-lg disabled:opacity-40 bg-white">Next →</button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
