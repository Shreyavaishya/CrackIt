
"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Mic,
  LogOut,
  Menu,
  X,
  Loader2,
  ArrowUpRight,
} from "lucide-react";
import { signOut as firebaseSignOut } from "firebase/auth";
import { toast } from "sonner";

import Brand from "@/components/Brand";
import { auth } from "@/firebase/client";
import { signOut } from "@/lib/actions/auth.action";
import { cn } from "@/lib/utils";

const navigation = [
  {
    label: "Overview",
    href: "/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Interviews",
    href: "/interview",
    icon: Mic,
  },
];

interface WorkspaceSidebarProps {
  user: {
    name: string;
    email: string;
  };
}

export default function WorkspaceSidebar({
  user,
}: WorkspaceSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name.charAt(0).toUpperCase())
    .join("");

  async function handleSignOut() {
    if (signingOut) return;

    setSigningOut(true);

    try {
      await firebaseSignOut(auth);
      await signOut();

      toast.success("Signed out successfully.");

      router.replace("/sign-in");
      router.refresh();
    } catch {
      toast.error("Unable to sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  function renderNavigation() {
    return (
      <nav
        aria-label="Workspace navigation"
        className="space-y-1"
      >
        {navigation.map((item) => {
          const active =
            pathname === item.href ||
            pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium transition-colors",
                active
                  ? "bg-secondary text-primary"
                  : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
              )}
            >
              <item.icon
                className="size-[18px] shrink-0"
                strokeWidth={1.8}
              />

              {item.label}
            </Link>
          );
        })}
      </nav>
    );
  }

  function renderAccount() {
    return (
      <div className="border-t border-border pt-4">
        <div className="flex items-center gap-3 px-2">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-primary">
            {initials || "C"}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">
              {user.name}
            </p>

            <p className="truncate text-xs text-muted-foreground">
              {user.email}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          className="mt-4 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground disabled:opacity-50"
        >
          {signingOut ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <LogOut className="size-4" />
          )}

          {signingOut ? "Signing out..." : "Sign out"}
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-r border-border bg-card px-5 py-7 lg:flex">

        <div className="px-2">
          <Brand href="/dashboard" />
        </div>

        <div className="mt-12">
          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Workspace
          </p>

          {renderNavigation()}
        </div>

        <div className="mt-auto">
          <Link
            href="/"
            className="mb-5 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            <ArrowUpRight className="size-4" />
            Visit website
          </Link>

          {renderAccount()}
        </div>
      </aside>

      {/* Mobile navigation */}
      <header className="sticky top-0 z-40 border-b border-border bg-card lg:hidden">
        <div className="flex h-16 items-center justify-between px-5">
          <Brand href="/dashboard" />

          <button
            type="button"
            aria-label={
              mobileOpen ? "Close navigation" : "Open navigation"
            }
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            onClick={() =>
              setMobileOpen((previous) => !previous)
            }
            className="flex size-10 items-center justify-center rounded-lg border border-border"
          >
            {mobileOpen ? (
              <X className="size-5" />
            ) : (
              <Menu className="size-5" />
            )}
          </button>
        </div>

        {mobileOpen && (
          <div
            id="mobile-navigation"
            className="space-y-5 border-t border-border px-5 py-5"
          >
            {renderNavigation()}

            <Link
              href="/"
              className="flex items-center gap-3 px-3 text-sm text-muted-foreground"
            >
              <ArrowUpRight className="size-4" />
              Visit website
            </Link>

            {renderAccount()}
          </div>
        )}
      </header>
    </>
  );
}
