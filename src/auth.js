import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],
  callbacks: {
    async signIn({ user }) {
      const email = user?.email || "";
      const allowedDomain = process.env.ALLOWED_DOMAIN;
      if (allowedDomain && !email.endsWith(`@${allowedDomain}`)) {
        return false;
      }

      // Sync user to database
      try {
        const adminEmail = process.env.ADMIN_EMAIL || "";
        const role = email === adminEmail ? "admin" : "bde";

        // Import supabase directly here to avoid circular deps
        const { createClient } = await import("@supabase/supabase-js");
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL || "",
          process.env.SUPABASE_SERVICE_ROLE_KEY || "",
          { auth: { persistSession: false } }
        );
        await supabase
          .from("users")
          .upsert(
            { email, name: user.name || "", image: user.image || "", role },
            { onConflict: "email" }
          );

        // Log login activity for BDE users (not admins)
        if (role === "bde") {
          await supabase.from("activity_logs").insert({
            user_email: email,
            user_name: user.name || "Unknown",
            role,
            action: "LOGIN",
            details: { method: "google", timestamp: new Date().toISOString() },
            flag: null,
          });
        }
      } catch (err) {
        console.error("User sync error:", err);
      }

      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        const adminEmail = process.env.ADMIN_EMAIL || "";
        token.role = user.email === adminEmail ? "admin" : "bde";
      }
      return token;
    },
    async session({ session, token }) {
      if (session?.user) {
        session.user.role = token.role;
      }
      return session;
    },
  },
  pages: {
    signIn: "/login",
    error: "/login",
  },
});
