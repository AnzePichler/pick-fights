// auth.ts
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";

import { prisma } from "@/lib/prisma";
import { UserRole } from "@prisma/client";

const loginSchema = z.object({
  email: z
    .string()
    .email()
    .transform((value) => value.toLowerCase()),
  password: z.string().min(1),
});

export const { handlers, auth: authenticatedSession, signIn, signOut } = NextAuth({
  session: {
    strategy: "jwt",
  },

  pages: {
    signIn: "/login",
  },

  providers: [
    Credentials({
      name: "Email and password",

      credentials: {
        email: {
          label: "Email",
          type: "email",
        },
        password: {
          label: "Password",
          type: "password",
        },
      },

      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);

        if (!parsed.success) {
          return null;
        }

        const { email, password } = parsed.data;

        const user = await prisma.user.findUnique({
          where: {
            email,
          },
          select: {
            id: true,
            email: true,
            username: true,
            displayName: true,
            passwordHash: true,
            role: true,
          },
        });

        if (!user || !user.passwordHash) {
          return null;
        }

        const passwordIsValid = await bcrypt.compare(
          password,
          user.passwordHash,
        );

        if (!passwordIsValid) {
          return null;
        }

        return {
          id: user.id,
          email: user.email,
          name: user.displayName || user.username,
          username: user.username,
          role: user.role,
        };
      },
    }),
  ],

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string;
        token.username = user.username as string;
        token.role = user.role as string;
      }

      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.username = token.username as string;
        session.user.role = token.role as UserRole;
      }

      return session;
    },
  },
});

// Only the guarded disposable sandbox may use the seeded demo identity.
export async function auth() {
  if (
    process.env.NODE_ENV === "development" &&
    process.env.PICKFIGHTS_LOCAL_SANDBOX === "1" &&
    process.env.DATABASE_URL === "postgresql://pickfights_local@127.0.0.1:55439/pickfights_fantasy_local"
  ) {
    const user = await prisma.user.findUnique({ where: { email: "demo@pickfights.local" } });
    if (!user) throw new Error("Local demo user is missing. Initialize the local sandbox first.");
    return {
      user: { id: user.id, email: user.email, name: user.displayName || user.username, username: user.username, role: user.role, image: user.imageUrl },
      expires: new Date(Date.now() + 86400000).toISOString(),
    };
  }
  return authenticatedSession();
}
