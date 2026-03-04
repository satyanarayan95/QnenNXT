import { Inter } from "next/font/google";
import "./globals.css";
import { SessionProvider } from "next-auth/react";
import { auth } from "@/auth";
import AppShell from "@/components/layout/AppShell";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata = {
  title: "QuenNXT | Team OS",
  description: "Attendance tracking and lead management for your BDE team",
};

export default async function RootLayout({ children }) {
  const session = await auth();

  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} antialiased bg-surface-900 text-slate-100`}>
        <SessionProvider session={session}>
          <AppShell session={session}>{children}</AppShell>
        </SessionProvider>
      </body>
    </html>
  );
}
