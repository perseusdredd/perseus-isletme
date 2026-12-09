import type { NextAuthConfig } from "next-auth";

export const authConfig = {
  pages: { signIn: "/giris" },
  session: { strategy: "jwt" },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const loggedIn = !!auth?.user;
      const p = request.nextUrl.pathname;
      const onApp = p.startsWith("/app") || p === "/yonetim" || p.startsWith("/yonetim/");
      if (onApp) return loggedIn;
      if (loggedIn && ["/giris", "/kayit"].includes(request.nextUrl.pathname)) {
        return Response.redirect(new URL("/app", request.nextUrl));
      }
      return true;
    },
    jwt({ token, user }) {
      if (user) token.id = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.id) session.user.id = token.id as string;
      return session;
    },
  },
} satisfies NextAuthConfig;
