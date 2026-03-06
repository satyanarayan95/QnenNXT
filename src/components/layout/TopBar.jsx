"use client";
import { useState, useEffect } from "react";
import { signOut } from "next-auth/react";
import { LogOut, Bell } from "lucide-react";
import { format } from "date-fns";
import { logActivity, ACTION_TYPES } from "@/lib/activityLogger";

export default function TopBar({ session }) {
  const [mounted, setMounted] = useState(false);
  const now = new Date();
  const greeting = now.getHours() < 12 ? "Good morning" : now.getHours() < 18 ? "Good afternoon" : "Good evening";
  const isAdmin = session?.user?.role === "admin" || session?.user?.role === "owner";

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSignOut = async () => {
    // Log logout for BDE users
    if (!isAdmin) {
      await logActivity({
        userEmail: session?.user?.email || "",
        userName: session?.user?.name || "",
        role: session?.user?.role || "bde",
        action: ACTION_TYPES.LOGOUT,
        details: { timestamp: new Date().toISOString() },
      });
    }
    signOut({ callbackUrl: "/login" });
  };

  return (
    <header className="glass-dark border-b border-indigo-500/10 px-6 py-3 flex items-center justify-between flex-shrink-0">
      <div className="min-w-[200px]">
        {mounted ? (
          <>
            <p className="text-sm text-slate-400">{format(now, "EEEE, MMMM d, yyyy")}</p>
            <p className="text-base font-semibold text-slate-100">
              {greeting}, <span className="text-gradient">{session?.user?.name?.split(" ")[0] || "there"}!</span>
            </p>
          </>
        ) : (
          <div className="animate-pulse space-y-1">
            <div className="h-4 w-32 bg-slate-700/50 rounded"></div>
            <div className="h-5 w-48 bg-slate-700/50 rounded"></div>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button className="relative p-2 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-white/5 transition-colors">
          <Bell size={18} />
          <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-indigo-400 rounded-full" />
        </button>

        <div className="h-6 w-px bg-slate-700" />

        <div className="flex items-center gap-2">
          {session?.user?.image ? (
            <img
              src={session.user.image}
              alt={session.user.name}
              className="w-8 h-8 rounded-full ring-2 ring-indigo-500/30"
            />
          ) : (
            <div className="w-8 h-8 rounded-full gradient-brand flex items-center justify-center text-xs font-bold text-white">
              {session?.user?.name?.[0]?.toUpperCase() || "U"}
            </div>
          )}
          <div className="hidden sm:block">
            <p className="text-xs font-medium text-slate-200">{session?.user?.name}</p>
            <p className="text-[10px] text-slate-500">{session?.user?.email}</p>
          </div>
        </div>

        <button
          onClick={handleSignOut}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-400 hover:text-red-400 border border-slate-700 hover:border-red-500/50 rounded-lg transition-all"
        >
          <LogOut size={13} />
          <span>Sign out</span>
        </button>
      </div>
    </header>
  );
}
