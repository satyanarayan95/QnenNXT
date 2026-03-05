"use client";
import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Clock, Database, ChevronLeft, ChevronRight, Zap, Shield, Eye } from "lucide-react";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, adminOnly: true },
  { href: "/attendance", label: "Attendance", icon: Clock },
  { href: "/leads", label: "Lead Database", icon: Database },
  { href: "/team", label: "Team Monitor", icon: Eye, adminOnly: true },
  { href: "/activity", label: "Activity Monitor", icon: Shield, adminOnly: true },
];

export default function Sidebar({ session }) {
  const [collapsed, setCollapsed] = useState(false);
  const pathname = usePathname();
  const role = session?.user?.role;
  const isAdmin = role === "admin" || role === "owner";

  const visibleItems = navItems.filter(item => !item.adminOnly || isAdmin);

  return (
    <aside
      className={`flex flex-col transition-all duration-300 ease-in-out glass-dark border-r border-indigo-500/10 ${
        collapsed ? "w-16" : "w-60"
      }`}
    >
      {/* Logo */}
      <div className={`flex items-center gap-3 px-4 py-5 border-b border-indigo-500/10 ${collapsed ? "justify-center" : ""}`}>
        <div className="w-8 h-8 rounded-lg gradient-brand flex items-center justify-center flex-shrink-0">
          <Zap size={16} className="text-white" />
        </div>
        {!collapsed && (
          <span className="font-bold text-white text-sm tracking-wide">
            Quen<span className="text-gradient">NXT</span>
          </span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 py-4 px-2 space-y-1">
        {visibleItems.map(({ href, label, icon: Icon }) => {
          const active = pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 group ${
                active
                  ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30"
                  : "text-slate-400 hover:text-slate-100 hover:bg-white/5"
              } ${collapsed ? "justify-center" : ""}`}
              title={collapsed ? label : ""}
            >
              <Icon size={18} className={`flex-shrink-0 ${active ? "text-indigo-400" : "group-hover:text-slate-300"}`} />
              {!collapsed && <span>{label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* User + Collapse toggle */}
      <div className="border-t border-indigo-500/10 p-3">
        {!collapsed && (
          <div className="flex items-center gap-2 px-2 py-2 mb-2">
            <div className="w-7 h-7 rounded-full bg-indigo-500/30 flex items-center justify-center text-xs font-semibold text-indigo-300 flex-shrink-0">
              {session?.user?.name?.[0]?.toUpperCase() || "U"}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-medium text-slate-200 truncate">{session?.user?.name || "User"}</p>
              <p className={`text-[10px] font-semibold uppercase tracking-wider ${isAdmin ? "text-amber-400" : "text-indigo-400"}`}>
                {role || "bde"}
              </p>
            </div>
          </div>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="w-full flex items-center justify-center p-2 rounded-lg text-slate-500 hover:text-slate-300 hover:bg-white/5 transition-colors"
        >
          {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
        </button>
      </div>
    </aside>
  );
}
