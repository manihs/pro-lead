"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  Users,
  Settings,
  LayoutDashboard,
  ChevronDown,
  ChevronRight,
  Shield,
  X,
  Building2,
  CreditCard,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  icon: React.ElementType;
  href: string;
  roles?: string[];
  children: { label: string; href: string; roles?: string[] }[] | null;
};

const nav: NavItem[] = [
  {
    label: "Dashboard",
    icon: LayoutDashboard,
    href: "/dashboard",
    children: null,
  },
  {
    label: "Leads",
    icon: Users,
    href: "/leads",
    children: [
      { label: "All Leads", href: "/leads" },
      { label: "Upload", href: "/leads/upload", roles: ["ADMIN", "MANAGER"] },
      { label: "Groups", href: "/leads/groups" },
    ],
  },
  {
    label: "Settings",
    icon: Settings,
    href: "/settings",
    roles: ["ADMIN", "MANAGER"],
    children: [
      { label: "Team", href: "/settings/team", roles: ["ADMIN"] },
      { label: "Sources", href: "/settings/leads/sources", roles: ["ADMIN"] },
      { label: "Statuses", href: "/settings/leads/statuses", roles: ["ADMIN"] },
      { label: "Products", href: "/settings/leads/products", roles: ["ADMIN"] },
      { label: "Labels", href: "/settings/leads/labels", roles: ["ADMIN"] },
      { label: "Scoring", href: "/settings/leads/scoring", roles: ["ADMIN"] },
      { label: "Notifications", href: "/settings/notifications" },
      { label: "Email Config", href: "/settings/email", roles: ["ADMIN"] },
      { label: "Subscription", href: "/settings/subscription", roles: ["ADMIN"] },
      { label: "Integrations", href: "/settings/integrations", roles: ["ADMIN"] },
    ],
  },
];

export default function Sidebar({ onClose }: { onClose?: () => void }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const role = session?.user.role ?? "";
  const isSuperAdmin = session?.user.isSuperAdmin ?? false;

  const [open, setOpen] = useState<Record<string, boolean>>({ Leads: true, Settings: false });

  function isAllowed(roles?: string[]) {
    if (!roles) return true;
    return roles.includes(role);
  }

  function handleNavClick() {
    onClose?.();
  }

  return (
    <aside className="w-60 min-h-screen bg-gray-900 flex flex-col">
      <div className="px-4 py-5 border-b border-gray-700 flex items-center justify-between">
        <span className="text-white font-bold text-lg tracking-tight">LeadSM</span>
        {onClose && (
          <button
            onClick={onClose}
            className="md:hidden text-gray-400 hover:text-white p-1"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {nav.map((item) => {
          if (!isAllowed(item.roles)) return null;

          const Icon = item.icon;
          const isOpen = open[item.label];
          const isActive = pathname === item.href || (item.children && pathname.startsWith(item.href));

          if (!item.children) {
            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={handleNavClick}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  isActive
                    ? "bg-gray-700 text-white"
                    : "text-gray-400 hover:bg-gray-800 hover:text-white"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            );
          }

          const visibleChildren = item.children.filter((c) => isAllowed(c.roles));
          if (visibleChildren.length === 0) return null;

          return (
            <div key={item.label}>
              <button
                onClick={() => setOpen((p) => ({ ...p, [item.label]: !p[item.label] }))}
                className={cn(
                  "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  isActive
                    ? "bg-gray-700 text-white"
                    : "text-gray-400 hover:bg-gray-800 hover:text-white"
                )}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="flex-1 text-left">{item.label}</span>
                {isOpen ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>

              {isOpen && (
                <div className="mt-1 ml-7 space-y-0.5">
                  {visibleChildren.map((child) => (
                    <Link
                      key={child.href}
                      href={child.href}
                      onClick={handleNavClick}
                      className={cn(
                        "block px-3 py-1.5 text-sm rounded-lg transition-colors",
                        pathname === child.href
                          ? "text-white bg-blue-600"
                          : "text-gray-400 hover:text-white hover:bg-gray-800"
                      )}
                    >
                      {child.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      {/* Super Admin section */}
      {isSuperAdmin && (
        <div className="px-3 pb-2 border-t border-gray-700 pt-3 space-y-0.5">
          <p className="px-3 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Super Admin</p>
          {[
            { label: "Dashboard", href: "/super-admin", exact: true },
            { label: "Organizations", href: "/super-admin/organizations" },
            { label: "Users", href: "/super-admin/users" },
            { label: "Plans", href: "/super-admin/plans" },
          ].map(({ label, href, exact }) => {
            const active = exact ? pathname === href : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                onClick={handleNavClick}
                className={cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  active
                    ? "bg-purple-700 text-white"
                    : "text-purple-400 hover:bg-gray-800 hover:text-purple-300"
                )}
              >
                <Building2 className="w-4 h-4 shrink-0" />
                {label}
              </Link>
            );
          })}
        </div>
      )}

      {/* Role badge at bottom */}
      {role && (
        <div className="px-4 py-3 border-t border-gray-700">
          <div className="flex items-center gap-2 text-xs text-gray-400">
            {isSuperAdmin ? (
              <Building2 className="w-3.5 h-3.5 shrink-0 text-purple-400" />
            ) : (
              <Shield className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="capitalize">
              {isSuperAdmin ? "Super Admin" : role.toLowerCase()}
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-0.5 truncate">{session?.user.email}</p>
          {session?.user.organizationName && !isSuperAdmin && (
            <p className="text-xs text-gray-600 mt-0.5 truncate flex items-center gap-1">
              <CreditCard className="w-3 h-3 shrink-0" />
              {session.user.organizationName}
            </p>
          )}
        </div>
      )}
    </aside>
  );
}
