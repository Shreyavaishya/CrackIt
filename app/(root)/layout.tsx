
import type { ReactNode } from "react";
import { redirect } from "next/navigation";

import Brand from "@/components/Brand";
import { isAuthenticated } from "@/lib/actions/auth.action";

export default async function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const authenticated = await isAuthenticated();

  if (!authenticated) {
    redirect("/sign-in");
  }

  return (
    <div className="root-layout">
      <nav className="flex items-center justify-between">
        <Brand href="/dashboard" />
      </nav>

      {children}
    </div>
  );
}
