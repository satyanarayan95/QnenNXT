import { auth } from "@/auth";
import { redirect } from "next/navigation";
import TeamMonitorClient from "./TeamMonitorClient";

export const metadata = { title: "Team Monitor | QuenNXT" };

export default async function TeamPage() {
  const session = await auth();
  if (!session) redirect("/login");
  if (session.user?.role !== "admin" && session.user?.role !== "owner") redirect("/attendance");
  return <TeamMonitorClient />;
}
