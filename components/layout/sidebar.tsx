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
    ],
  },
];

export default function Sidebar({ onClose }: { onClose?: () => void }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const role = session?.user.role ?? "";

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

      {/* Role badge at bottom */}
      {role && (
        <div className="px-4 py-3 border-t border-gray-700">
          <div className="flex items-center gap-2 text-xs text-gray-400">
            <Shield className="w-3.5 h-3.5 shrink-0" />
            <span className="capitalize">{role.toLowerCase()}</span>
          </div>
          <p className="text-xs text-gray-500 mt-0.5 truncate">{session?.user.email}</p>
        </div>
      )}
    </aside>
  );
}
