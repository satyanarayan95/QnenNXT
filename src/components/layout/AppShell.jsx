"use client";
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Sidebar from "./Sidebar";
import TopBar from "./TopBar";
import { logActivity, ACTION_TYPES } from "@/lib/activityLogger";

export default function AppShell({ children, session }) {
  const pathname = usePathname();
  const isLoginPage = pathname === "/login";
  const prevPathRef = useRef(null);

  // Log page visits
  useEffect(() => {
    if (!session?.user?.email || isLoginPage) return;
    if (pathname === prevPathRef.current) return;
    prevPathRef.current = pathname;

    logActivity({
      action: ACTION_TYPES.PAGE_VISIT,
      userEmail: session.user.email,
      userName: session.user.name,
      role: session.user.role,
      details: { page: pathname },
    });
  }, [pathname, session, isLoginPage]);

  if (isLoginPage || !session) {
    return <>{children}</>;
  }

  return (
    <div className="flex h-screen overflow-hidden bg-surface-900">
      <Sidebar session={session} />
      <div className="flex flex-col flex-1 overflow-hidden">
        <TopBar session={session} />
        <main className="flex-1 overflow-auto p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
