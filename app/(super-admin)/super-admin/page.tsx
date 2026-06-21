"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Building2, Users, CreditCard, TrendingUp, DollarSign, XCircle, Clock, CheckCircle } from "lucide-react";
import { formatDate } from "@/lib/utils";

type Stats = {
  totalOrgs: number;
  activeOrgs: number;
  inactiveOrgs: number;
  totalUsers: number;
  mrr: number;
  subscriptions: { trial: number; active: number; inactive: number; expired: number };
  recentOrgs: {
    id: string;
    name: string;
    createdAt: string;
    isActive: boolean;
    subscription: { status: string; plan: { name: string } | null } | null;
  }[];
  planBreakdown: { plan: string; count: number }[];
};

const statusBadge: Record<string, string> = {
  TRIAL: "bg-yellow-100 text-yellow-700",
  ACTIVE: "bg-green-100 text-green-700",
  INACTIVE: "bg-gray-100 text-gray-500",
  EXPIRED: "bg-red-100 text-red-700",
};

export default function SuperAdminPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/super-admin/stats")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data) setStats(data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="p-4 sm:p-6 space-y-4">
        <div className="h-8 w-48 bg-gray-100 rounded animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 bg-gray-100 rounded-xl animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Super Admin</h1>
        <p className="text-sm text-gray-500 mt-1">Platform-wide overview</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <StatCard icon={Building2} label="Total Orgs" value={stats?.totalOrgs ?? 0} color="blue" />
        <StatCard icon={TrendingUp} label="Active Orgs" value={stats?.activeOrgs ?? 0} color="green" />
        <StatCard icon={XCircle} label="Inactive" value={stats?.inactiveOrgs ?? 0} color="red" />
        <StatCard icon={Users} label="Total Users" value={stats?.totalUsers ?? 0} color="purple" />
        <StatCard icon={Clock} label="On Trial" value={stats?.subscriptions.trial ?? 0} color="yellow" />
        <StatCard
          icon={DollarSign}
          label="MRR"
          value={`$${(stats?.mrr ?? 0).toFixed(0)}`}
          color="emerald"
          raw
        />
      </div>

      {/* Sub-status strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { key: "trial", label: "Trial", icon: Clock, color: "yellow" },
          { key: "active", label: "Active", icon: CheckCircle, color: "green" },
          { key: "inactive", label: "Inactive", icon: XCircle, color: "gray" },
          { key: "expired", label: "Expired", icon: XCircle, color: "red" },
        ].map(({ key, label, icon: Icon, color }) => (
          <div key={key} className="bg-white border border-gray-200 rounded-xl p-4 flex items-center gap-3">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center bg-${color}-50`}>
              <Icon className={`w-4 h-4 text-${color}-500`} />
            </div>
            <div>
              <p className="text-lg font-bold text-gray-900">
                {stats?.subscriptions[key as keyof typeof stats.subscriptions] ?? 0}
              </p>
              <p className="text-xs text-gray-500">{label} subscriptions</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Navigation cards */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">Manage</h2>
          <NavCard href="/super-admin/organizations" icon={Building2} title="Organizations" description="Manage orgs, subscriptions, activate/deactivate" />
          <NavCard href="/super-admin/users" icon={Users} title="All Users" description="View and manage users across all organizations" />
          <NavCard href="/super-admin/plans" icon={CreditCard} title="Plans" description="Create and manage subscription plans" />
        </div>

        {/* Plan breakdown */}
        {stats?.planBreakdown && stats.planBreakdown.length > 0 && (
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <h2 className="text-sm font-semibold text-gray-700 mb-4">Orgs by Plan</h2>
            <div className="space-y-3">
              {stats.planBreakdown.map((p) => (
                <div key={p.plan} className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="flex justify-between text-sm mb-1">
                      <span className="font-medium text-gray-700">{p.plan}</span>
                      <span className="text-gray-500">{p.count}</span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-blue-500 rounded-full"
                        style={{ width: `${Math.round((p.count / (stats.totalOrgs || 1)) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent orgs */}
        {stats?.recentOrgs && stats.recentOrgs.length > 0 && (
          <div className="bg-white border border-gray-200 rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm font-semibold text-gray-700">Recent Organizations</h2>
              <Link href="/super-admin/organizations" className="text-xs text-blue-600 hover:text-blue-800">
                View all
              </Link>
            </div>
            <div className="space-y-3">
              {stats.recentOrgs.map((org) => (
                <Link
                  key={org.id}
                  href={`/super-admin/organizations/${org.id}`}
                  className="flex items-center justify-between group"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-gray-900 truncate group-hover:text-blue-600 transition-colors">
                      {org.name}
                    </p>
                    <p className="text-xs text-gray-400">{formatDate(org.createdAt)}</p>
                  </div>
                  {org.subscription && (
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ml-2 shrink-0 ${statusBadge[org.subscription.status] ?? ""}`}>
                      {org.subscription.plan?.name ?? org.subscription.status}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon, label, value, color, raw,
}: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  color: string;
  raw?: boolean;
}) {
  const colors: Record<string, string> = {
    blue: "bg-blue-50 text-blue-600",
    green: "bg-green-50 text-green-600",
    purple: "bg-purple-50 text-purple-600",
    yellow: "bg-yellow-50 text-yellow-600",
    red: "bg-red-50 text-red-500",
    emerald: "bg-emerald-50 text-emerald-600",
    gray: "bg-gray-50 text-gray-500",
  };
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-3 ${colors[color]}`}>
        <Icon className="w-4 h-4" />
      </div>
      <p className="text-xl font-bold text-gray-900">
        {raw ? value : typeof value === "number" ? value.toLocaleString() : value}
      </p>
      <p className="text-xs text-gray-500 mt-0.5">{label}</p>
    </div>
  );
}

function NavCard({
  href, icon: Icon, title, description,
}: {
  href: string;
  icon: React.ElementType;
  title: string;
  description: string;
}) {
  return (
    <Link
      href={href}
      className="bg-white border border-gray-200 rounded-xl p-4 hover:border-blue-300 hover:shadow-sm transition-all group flex items-center gap-3"
    >
      <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center shrink-0">
        <Icon className="w-4 h-4 text-blue-600" />
      </div>
      <div className="min-w-0">
        <h3 className="font-semibold text-gray-900 group-hover:text-blue-600 transition-colors text-sm">{title}</h3>
        <p className="text-xs text-gray-500 truncate">{description}</p>
      </div>
    </Link>
  );
}
