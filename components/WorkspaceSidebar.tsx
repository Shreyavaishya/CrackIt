"use client";

import { clearAllInterviewCheckpoints } from "@/lib/interview-checkpoint.client";

import { useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import {
  LayoutDashboard,
  History,
  BarChart3,
  Mic,
  LogOut,
  Menu,
  X,
  Loader2,
  ArrowUpRight,
  Settings,
} from "lucide-react";

import { toast } from "sonner";

import Brand from "@/components/Brand";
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
  {
    label: "History",
    href: "/history",
    icon: History,
  },
  {
    label: "Analytics",
    href: "/analytics",
    icon: BarChart3,
  },
  {
    label: "Settings",
    href: "/settings",
    icon: Settings,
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

  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const signingOutRef = useRef(false);

  const initials = user.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name.charAt(0).toUpperCase())
    .join("");

  function closeMobileNavigation(restoreFocus = false) {
    setMobileOpen(false);

    if (restoreFocus) {
      menuButtonRef.current?.focus();
    }
  }

  async function handleSignOut() {
    if (signingOutRef.current) return;

    signingOutRef.current = true;
    setSigningOut(true);

    try {
      const [{ signOut: firebaseSignOut }, { auth }] =
        await Promise.all([
          import("firebase/auth"),
          import("@/firebase/client"),
        ]);

      await auth.authStateReady();
      await firebaseSignOut(auth);
      await signOut();

      clearAllInterviewCheckpoints();

      closeMobileNavigation();

      toast.success("Signed out successfully.");

      router.replace("/sign-in");
      router.refresh();
    } catch {
      toast.error("Unable to sign out. Please try again.");
    } finally {
      signingOutRef.current = false;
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
          const exactMatch = pathname === item.href;

          const active =
            exactMatch ||
            pathname.startsWith(`${item.href}/`);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => closeMobileNavigation()}
              aria-current={
                exactMatch
                  ? "page"
                  : active
                    ? "location"
                    : undefined
              }
              className={cn(
                "relative flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium",
                "transition-colors duration-150",
                active
                  ? "bg-secondary text-primary"
                  : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
              )}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r-full bg-primary"
                />
              )}

              <item.icon
                aria-hidden="true"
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
          <div
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold text-primary"
          >
            {initials || "C"}
          </div>

          <div className="min-w-0 flex-1">
            <p
              title={user.name}
              className="truncate text-sm font-semibold"
            >
              {user.name}
            </p>

            <p
              title={user.email}
              className="truncate text-xs text-muted-foreground"
            >
              {user.email}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          aria-busy={signingOut}
          className="mt-4 flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
        >
          {signingOut ? (
            <Loader2
              aria-hidden="true"
              className="size-4 motion-safe:animate-spin"
            />
          ) : (
            <LogOut
              aria-hidden="true"
              className="size-4"
            />
          )}

          {signingOut ? "Signing out..." : "Sign out"}
        </button>
      </div>
    );
  }

  function renderWebsiteLink() {
    return (
      <Link
        href="/"
        onClick={() => closeMobileNavigation()}
        className="flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-muted-foreground transition-colors duration-150 hover:bg-secondary hover:text-foreground"
      >
        <ArrowUpRight
          aria-hidden="true"
          className="size-4"
        />

        Visit website
      </Link>
    );
  }

  return (
    <>
      {/* Desktop sidebar */}

      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col overflow-y-auto border-r border-border bg-card px-4 py-7 lg:flex xl:w-64 xl:px-5">
        <div className="px-2">
          <Brand href="/dashboard" />
        </div>

        <div className="mt-10">
          <p className="mb-3 px-3 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted-foreground">
            Workspace
          </p>

          {renderNavigation()}
        </div>

        <div className="mt-auto pt-8">
          <div className="mb-4">
            {renderWebsiteLink()}
          </div>

          {renderAccount()}
        </div>
      </aside>

      {/* Mobile navigation */}

      <header
        className="sticky top-0 z-40 border-b border-border bg-card lg:hidden"
        onKeyDown={(event) => {
          if (event.key === "Escape" && mobileOpen) {
            event.preventDefault();
            closeMobileNavigation(true);
          }
        }}
      >
        <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
          <div onClick={() => closeMobileNavigation()}>
            <Brand href="/dashboard" />
          </div>

          <button
            ref={menuButtonRef}
            type="button"
            aria-label={
              mobileOpen
                ? "Close navigation"
                : "Open navigation"
            }
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            onClick={() =>
              setMobileOpen((previous) => !previous)
            }
            className="relative flex size-11 shrink-0 items-center justify-center rounded-lg border border-border transition-colors duration-150 hover:bg-secondary"
          >
            <Menu
              aria-hidden="true"
              className={cn(
                "absolute size-5 transition-all duration-200 motion-reduce:transition-none",
                mobileOpen
                  ? "rotate-90 scale-75 opacity-0"
                  : "rotate-0 scale-100 opacity-100"
              )}
            />

            <X
              aria-hidden="true"
              className={cn(
                "absolute size-5 transition-all duration-200 motion-reduce:transition-none",
                mobileOpen
                  ? "rotate-0 scale-100 opacity-100"
                  : "-rotate-90 scale-75 opacity-0"
              )}
            />
          </button>
        </div>

        <div
          id="mobile-navigation"
          data-open={mobileOpen}
          inert={!mobileOpen}
          aria-hidden={!mobileOpen}
          className="mobile-navigation-panel absolute inset-x-0 top-full bg-card shadow-lg shadow-black/5"
        >
          <div>
            <div className="max-h-[calc(100dvh-4rem)] space-y-4 overflow-y-auto overscroll-contain border-b border-border px-4 py-5 sm:px-6">
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Workspace
              </p>

              {renderNavigation()}

              {renderWebsiteLink()}

              {renderAccount()}
            </div>
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div
          aria-hidden="true"
          onClick={() => closeMobileNavigation(true)}
          className="fixed inset-0 z-30 bg-foreground/15 motion-safe:animate-fadeIn lg:hidden"
        />
      )}
    </>
  );
}
