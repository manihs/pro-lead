"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";

type Option = { id: string; name: string; color?: string };
type User = { id: string; name: string | null; email: string };

type Props = {
  initialData?: Record<string, unknown>;
  leadId?: string;
  onSaved?: () => void;
};

export default function LeadForm({ initialData, leadId, onSaved }: Props) {
  const router = useRouter();
  const isEdit = !!leadId;

  const [sources, setSources] = useState<Option[]>([]);
  const [statuses, setStatuses] = useState<Option[]>([]);
  const [labels, setLabels] = useState<Option[]>([]);
  const [products, setProducts] = useState<Option[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    firstName: "", lastName: "", email: "", phone: "",
    company: "", website: "", address: "", notes: "",
    sourceId: "", statusId: "", labelId: "", assignedToId: "",
    productIds: [] as string[],
    ...initialData,
  });

  useEffect(() => {
    Promise.all([
      fetch("/api/settings/sources").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/settings/statuses").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/settings/labels").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/settings/products").then((r) => (r.ok ? r.json() : null)),
      fetch("/api/users").then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]).then(([s, st, l, p, u]) => {
      setSources(Array.isArray(s) ? s : []);
      setStatuses(Array.isArray(st) ? st : []);
      setLabels(Array.isArray(l) ? l : []);
      setProducts(Array.isArray(p) ? p : []);
      setUsers(Array.isArray(u) ? u : []);
    }).catch(() => {});
  }, []);

  const set = (key: string, val: unknown) => setForm((f) => ({ ...f, [key]: val }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const res = await fetch(isEdit ? `/api/leads/${leadId}` : "/api/leads", {
      method: isEdit ? "PATCH" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });

    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error?.message ?? "Failed to save lead");
      setLoading(false);
      return;
    }

    const lead = await res.json();
    if (onSaved) { onSaved(); } else { router.push(`/leads/${lead.id}`); }
  }

  const inputCls = "w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500";
  const labelCls = "block text-sm font-medium text-gray-700 mb-1";

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {!isEdit && (
        <Link href="/leads" className="inline-flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700">
          <ArrowLeft className="w-4 h-4" /> Back to Leads
        </Link>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6 space-y-6">
        <h2 className="font-semibold text-gray-900">Personal Information</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>First Name *</label>
            <input required className={inputCls} value={form.firstName as string} onChange={(e) => set("firstName", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Last Name *</label>
            <input required className={inputCls} value={form.lastName as string} onChange={(e) => set("lastName", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Email</label>
            <input type="email" className={inputCls} value={form.email as string} onChange={(e) => set("email", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Phone</label>
            <input className={inputCls} value={form.phone as string} onChange={(e) => set("phone", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Company</label>
            <input className={inputCls} value={form.company as string} onChange={(e) => set("company", e.target.value)} />
          </div>
          <div>
            <label className={labelCls}>Website</label>
            <input type="url" className={inputCls} value={form.website as string} onChange={(e) => set("website", e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelCls}>Address</label>
            <input className={inputCls} value={form.address as string} onChange={(e) => set("address", e.target.value)} />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-6 space-y-4">
        <h2 className="font-semibold text-gray-900">Lead Details</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={labelCls}>Source</label>
            <select className={inputCls} value={form.sourceId as string} onChange={(e) => set("sourceId", e.target.value)}>
              <option value="">Select source…</option>
              {sources.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Status</label>
            <select className={inputCls} value={form.statusId as string} onChange={(e) => set("statusId", e.target.value)}>
              <option value="">Select status…</option>
              {statuses.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Label</label>
            <select className={inputCls} value={form.labelId as string} onChange={(e) => set("labelId", e.target.value)}>
              <option value="">Select label…</option>
              {labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          <div>
            <label className={labelCls}>Assigned To</label>
            <select className={inputCls} value={form.assignedToId as string} onChange={(e) => set("assignedToId", e.target.value)}>
              <option value="">Unassigned</option>
              {users.map((u) => <option key={u.id} value={u.id}>{u.name ?? u.email}</option>)}
            </select>
          </div>
        </div>

        {products.length > 0 && (
          <div>
            <label className={labelCls}>Products & Services</label>
            <div className="flex flex-wrap gap-2 mt-1">
              {products.map((p) => {
                const ids = form.productIds as string[];
                const checked = ids.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => set("productIds", checked ? ids.filter((id) => id !== p.id) : [...ids, p.id])}
                    className={`px-3 py-1 text-sm rounded-full border transition-colors ${
                      checked ? "bg-blue-600 text-white border-blue-600" : "border-gray-300 text-gray-600 hover:border-blue-400"
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div>
          <label className={labelCls}>Notes</label>
          <textarea
            rows={4}
            className={inputCls}
            value={form.notes as string}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Add any notes about this lead…"
          />
        </div>
      </div>

      {error && (
        <p className="text-sm text-red-600 bg-red-50 px-4 py-3 rounded-lg">{error}</p>
      )}

      <div className="flex gap-3">
        <button
          type="submit"
          disabled={loading}
          className="flex items-center gap-2 px-5 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium text-sm"
        >
          <Save className="w-4 h-4" />
          {loading ? "Saving…" : isEdit ? "Save Changes" : "Create Lead"}
        </button>
        {!isEdit && (
          <Link href="/leads" className="px-5 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50">
            Cancel
          </Link>
        )}
      </div>
    </form>
  );
}
