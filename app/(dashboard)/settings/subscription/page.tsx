"use client";

import { useEffect, useState } from "react";
import { CreditCard, Users, BarChart2, Calendar, CheckCircle, XCircle, Clock } from "lucide-react";

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: "$", INR: "₹", EUR: "€", GBP: "£", AUD: "A$", CAD: "CA$", SGD: "S$", AED: "AED",
};

function currencySymbol(code?: string | null) {
  return CURRENCY_SYMBOLS[code ?? "USD"] ?? code ?? "$";
}

type Subscription = {
  id: string;
  status: string;
  trialEndsAt: string | null;
  endsAt: string | null;
  startsAt: string;
  plan: {
    name: string;
    description: string | null;
    price: number;
    currency?: string;
    maxUsers: number;
    maxLeads: number;
  };
};

type OrgInfo = {
  name: string;
  isActive: boolean;
  subscription: Subscription | null;
  _count: { users: number; leads: number };
};

const statusConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  TRIAL: { label: "Trial", color: "bg-yellow-100 text-yellow-700", icon: Clock },
  ACTIVE: { label: "Active", color: "bg-green-100 text-green-700", icon: CheckCircle },
  INACTIVE: { label: "Inactive", color: "bg-gray-100 text-gray-600", icon: XCircle },
  EXPIRED: { label: "Expired", color: "bg-red-100 text-red-700", icon: XCircle },
};

export default function SubscriptionPage() {
  const [info, setInfo] = useState<OrgInfo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/settings/subscription")
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => { if (data && !data.error) setInfo(data); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-6 text-gray-500 text-sm">Loading…</div>;
  if (!info) return <div className="p-6 text-red-500 text-sm">Failed to load subscription info.</div>;

  const sub = info.subscription;
  const status = sub?.status ?? "NONE";
  const cfg = statusConfig[status];

  return (
    <div className="p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Subscription</h1>
        <p className="text-sm text-gray-500 mt-1">{info.name}</p>
      </div>

      {/* Current plan card */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">
              {sub ? sub.plan.name : "No Plan"}
            </h2>
            {sub?.plan.description && (
              <p className="text-sm text-gray-500 mt-0.5">{sub.plan.description}</p>
            )}
          </div>
          {cfg && (
            <span className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-medium whitespace-nowrap ${cfg.color}`}>
              <cfg.icon className="w-3.5 h-3.5" />
              {cfg.label}
            </span>
          )}
        </div>

        {sub && (
          <>
            <div className="text-3xl font-bold text-gray-900">
              {currencySymbol(sub.plan.currency)}{sub.plan.price.toLocaleString()}
              <span className="text-base font-normal text-gray-500">/month</span>
              {sub.plan.currency && sub.plan.currency !== "USD" && (
                <span className="ml-2 text-sm font-normal text-gray-400">{sub.plan.currency}</span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <InfoBlock icon={Users} label="Max Users" value={sub.plan.maxUsers} used={info._count?.users ?? 0} />
              <InfoBlock icon={BarChart2} label="Max Leads" value={sub.plan.maxLeads} used={info._count?.leads ?? 0} />
              {sub.trialEndsAt && (
                <InfoBlock
                  icon={Calendar}
                  label="Trial Ends"
                  value={new Date(sub.trialEndsAt).toLocaleDateString()}
                  plain
                />
              )}
              {sub.endsAt && (
                <InfoBlock
                  icon={Calendar}
                  label="Renews"
                  value={new Date(sub.endsAt).toLocaleDateString()}
                  plain
                />
              )}
            </div>
          </>
        )}

        {!sub && (
          <p className="text-sm text-gray-500">
            Your organization has no active subscription. Contact the platform administrator to activate a plan.
          </p>
        )}
      </div>

      {/* Usage summary */}
      <div className="bg-white border border-gray-200 rounded-xl p-6 space-y-3">
        <h2 className="font-semibold text-gray-900">Current Usage</h2>
        <div className="grid grid-cols-2 gap-4">
          <UsageBar label="Team Members" used={info._count?.users ?? 0} max={sub?.plan.maxUsers ?? Infinity} />
          <UsageBar label="Leads" used={info._count?.leads ?? 0} max={sub?.plan.maxLeads ?? Infinity} />
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-sm text-blue-700">
        To upgrade, downgrade, or cancel your subscription, please contact your platform administrator.
      </div>
    </div>
  );
}

function InfoBlock({
  icon: Icon,
  label,
  value,
  used,
  plain,
}: {
  icon: React.ElementType;
  label: string;
  value: number | string;
  used?: number;
  plain?: boolean;
}) {
  return (
    <div className="bg-gray-50 rounded-lg p-3">
      <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-1">
        <Icon className="w-3.5 h-3.5" /> {label}
      </div>
      {plain ? (
        <p className="text-sm font-semibold text-gray-900">{value}</p>
      ) : (
        <p className="text-sm font-semibold text-gray-900">
          {used !== undefined ? `${used} / ` : ""}{typeof value === "number" ? value.toLocaleString() : value}
        </p>
      )}
    </div>
  );
}

function UsageBar({ label, used, max }: { label: string; used: number; max: number }) {
  const pct = max === Infinity ? 0 : Math.min(100, Math.round((used / max) * 100));
  const color = pct > 90 ? "bg-red-500" : pct > 70 ? "bg-yellow-500" : "bg-blue-500";
  return (
    <div>
      <div className="flex justify-between text-xs text-gray-600 mb-1">
        <span>{label}</span>
        <span>{max === Infinity ? used : `${used}/${max}`}</span>
      </div>
      {max !== Infinity && (
        <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
          <div className={`h-full ${color} rounded-full transition-all`} style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}
