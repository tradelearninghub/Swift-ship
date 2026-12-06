"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Send,
  Users,
  UserCheck,
  Building2,
  CreditCard,
  LifeBuoy,
  Bell,
  BarChart3,
  Settings,
  ShieldCheck,
  Menu,
  X,
  MessageSquareQuote,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";
import { SignOutButton } from "@/components/SignOutButton";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    try {
      if (localStorage.getItem("admin_sidebar_collapsed") === "true") {
        setSidebarCollapsed(true);
      }
    } catch {}
  }, []);

  const toggleSidebar = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("admin_sidebar_collapsed", String(next));
      } catch {}
      return next;
    });
  };

  // Bypass admin operational sidebar and chrome for admin login
  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const navItems = [
    { section: "Core Operations" },
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
    { href: "/admin/bookings", label: "Bookings", icon: Package },
    { href: "/admin/shipments", label: "Shipments & AWB", icon: Send },

    { section: "Management" },
    { href: "/admin/customers", label: "Customers", icon: Users },
    { href: "/admin/staff", label: "Staff & Roles", icon: UserCheck },
    { href: "/admin/couriers", label: "Courier Partners", icon: Building2 },

    { section: "Finance & Support" },
    { href: "/admin/payments", label: "Payments", icon: CreditCard },
    { href: "/admin/support", label: "Support Tickets", icon: LifeBuoy },

    { section: "System & Website" },
    { href: "/admin/testimonials", label: "Testimonials & Partners", icon: MessageSquareQuote },
    { href: "/admin/notifications", label: "Notifications", icon: Bell },
    { href: "/admin/reports", label: "Reports", icon: BarChart3 },
    { href: "/admin/settings", label: "System Settings", icon: Settings },
  ];

  const isLinkActive = (href: string, exact?: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-screen bg-surface-admin-base flex flex-col md:flex-row text-sm">
      {/* Mobile Header Bar */}
      <div className="md:hidden bg-slate-900 text-white h-14 px-4 flex items-center justify-between border-b border-slate-800 shrink-0">
        <Link href="/admin" className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/ss-logo.jpg"
            alt="SS International Courier"
            className="h-8 w-auto object-contain bg-white rounded-md p-1"
          />
          <span className="font-bold text-sm text-white">Admin Operations</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Admin Sidebar (240px expanded or 68px icon-only shrunk on desktop, slide-out on mobile) */}
      <aside
        className={`${
          mobileMenuOpen ? "block" : "hidden"
        } md:flex w-full ${
          sidebarCollapsed ? "md:w-[68px]" : "md:w-60"
        } transition-all duration-200 bg-slate-900 text-slate-300 flex-col shrink-0 border-r border-slate-800 z-30`}
      >
        <div
          className={`hidden md:flex h-14 border-b border-slate-800 items-center ${
            sidebarCollapsed ? "px-2 justify-center" : "px-4 justify-between"
          }`}
        >
          <Link
            href="/admin"
            title="SS International Courier - Admin Control Center"
            className="flex items-center gap-2 min-w-0"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/ss-logo.jpg"
              alt="SS International Courier"
              className="h-8 w-auto object-contain bg-white rounded-md p-1 shrink-0"
            />
            {!sidebarCollapsed && (
              <div className="flex flex-col min-w-0">
                <span className="font-bold text-xs text-white leading-tight truncate">
                  SS International
                </span>
                <span className="text-[9px] text-[#C58B24] uppercase tracking-wider font-semibold">
                  Admin Panel
                </span>
              </div>
            )}
          </Link>
          {!sidebarCollapsed && (
            <span className="text-[10px] font-semibold uppercase bg-slate-800 text-brand-accent px-1.5 py-0.5 rounded shrink-0">
              v2.0
            </span>
          )}
        </div>

        <nav className={`flex-1 ${sidebarCollapsed ? "p-2" : "p-3"} space-y-0.5 overflow-y-auto`}>
          {navItems.map((item, idx) => {
            if ("section" in item) {
              return sidebarCollapsed ? (
                <div
                  key={idx}
                  title={item.section}
                  className="hidden md:block my-2 border-t border-slate-800 mx-1.5"
                />
              ) : (
                <div
                  key={idx}
                  className="text-[11px] font-bold uppercase text-slate-500 px-3 pt-3 pb-1 tracking-wider"
                >
                  {item.section}
                </div>
              );
            }

            const Icon = item.icon!;
            const active = isLinkActive(item.href!, item.exact);

            return (
              <Link
                key={item.href}
                href={item.href!}
                title={sidebarCollapsed ? item.label : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className={`flex items-center ${
                  sidebarCollapsed ? "md:justify-center md:px-2" : "gap-2.5 px-3"
                } gap-2.5 px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                  active
                    ? "bg-brand-primary text-white shadow-sm font-bold"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className={sidebarCollapsed ? "md:hidden" : "truncate"}>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div
          className={`p-3 border-t border-slate-800 flex items-center text-xs ${
            sidebarCollapsed ? "md:flex-col md:gap-2.5 md:justify-center justify-between" : "justify-between"
          }`}
        >
          <div className="flex items-center gap-2 min-w-0" title="Super Admin (admin@sscourierservice.in)">
            <div className="w-7 h-7 rounded-full bg-slate-800 flex items-center justify-center font-bold text-white shrink-0">
              SA
            </div>
            <div className={sidebarCollapsed ? "md:hidden min-w-0" : "min-w-0"}>
              <div className="font-semibold text-white truncate">Super Admin</div>
              <div className="text-[10px] text-slate-400 truncate">admin@sscourierservice.in</div>
            </div>
          </div>
          <SignOutButton showText={false} className="text-slate-400 hover:text-rose-400 shrink-0" />
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-auto">
        <header className="hidden md:flex h-14 bg-surface-base border-b border-border-default px-4 lg:px-6 items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={toggleSidebar}
              title={sidebarCollapsed ? "Expand sidebar" : "Shrink sidebar (icons only)"}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Shrink sidebar (icons only)"}
              className="p-1.5 rounded-lg border border-border-default bg-surface-subtle hover:bg-slate-100 text-text-secondary hover:text-brand-primary transition-colors cursor-pointer"
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
            <h1 className="text-base font-bold text-text-primary">Admin Control Center</h1>
            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-medium bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-200">
              <ShieldCheck className="w-3 h-3" /> System Operational
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              target="_blank"
              className="text-xs text-text-secondary hover:text-brand-primary font-medium"
            >
              View Live Website ↗
            </Link>
          </div>
        </header>

        <main
          className={`flex-1 p-4 md:p-5 ${
            sidebarCollapsed ? "max-w-full" : "max-w-[1600px]"
          } w-full mx-auto transition-all`}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
