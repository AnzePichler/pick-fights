// components/Navbar.tsx
import { signOut } from "@/auth";
import { auth } from "@/auth";
import ThemeToggle from "./ThemeToggle";
import SidebarLinks from "./SidebarLinks";
import "./sidebar.css";
import Link from "next/link";
import LiveResultsRefresh from "./LiveResultsRefresh";

export default async function Navbar({ picksView, canViewOthers = false }: { picksView?: "mine" | "others"; canViewOthers?: boolean } = {}) {
  const session = await auth();

  const shownName = session?.user?.name || session?.user?.username || "Account";

  return (
    <header className="pf-sidebar">
      <nav className="pf-sidebar-inner" aria-label="Main navigation">
        <Link
          href="/picks"
          className="text-2xl font-black italic tracking-tight text-neutral-800"
        >
          Pick Fights
        </Link>

        <SidebarLinks admin={session?.user?.role === "ADMIN"} picksView={picksView} canViewOthers={canViewOthers} />

        <div className="pf-sidebar-account">
          <ThemeToggle />
          {session?.user ? (
            <>
              <Link
                href="/account"
                className="pf-action flex items-center gap-2 rounded-xl bg-neutral-100 px-3 py-1.5 hover:bg-neutral-200"
              >
                <Avatar imageUrl={null} name={shownName} />

                <span className="hidden text-sm font-bold text-neutral-700 sm:inline">
                  {shownName}
                </span>
              </Link>

              <form
                action={async () => {
                  "use server";

                  await signOut({
                    redirectTo: "/login",
                  });
                }}
              >
                <button
                  type="submit"
                  aria-label="Log out"
                  title="Log out"
                  className="pf-action rounded-xl bg-neutral-900 px-5 py-3 text-sm font-bold text-white hover:bg-neutral-700"
                >
                  <svg className="pf-logout-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4 M14 8l4 4-4 4 M8 12h13" /></svg>
                  <span className="pf-logout-label">Log out</span>
                </button>
              </form>
            </>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm font-bold text-neutral-700 transition hover:text-neutral-900"
              >
                Log in
              </Link>

              <Link
                href="/signup"
                className="pf-action rounded-xl bg-[#2b7fff] px-4 py-2 text-sm font-bold text-white hover:bg-blue-700"
              >
                Sign up
              </Link>
            </>
          )}
        </div>
      </nav>

      {session?.user && <LiveResultsRefresh />}
    </header>
  );
}

function Avatar({
  imageUrl,
  name,
}: {
  imageUrl: string | null | undefined;
  name: string;
}) {
  if (imageUrl) {
    return (
      <span className="h-8 w-8 overflow-hidden rounded-full bg-neutral-200">
        <img src={imageUrl} alt={name} className="h-full w-full object-cover" />
      </span>
    );
  }

  return (
    <span className="flex h-8 w-8 items-center justify-center rounded-sm bg-neutral-300 text-xs font-black text-neutral-700">
      {getInitials(name)}
    </span>
  );
}

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "?";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
