import { auth } from "@/auth";
import { redirect } from "next/navigation";
import DashboardClient from "./DashboardClient";

export const metadata = { title: "Dashboard | QuenNXT" };

export default async function DashboardPage() {
  const session = await auth();
  if (!session || (session.user?.role !== "admin" && session.user?.role !== "owner")) redirect("/attendance");
  return <DashboardClient />;
}
