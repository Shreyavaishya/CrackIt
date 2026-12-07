
import type { ReactNode } from "react";

import WorkspaceSidebar from "@/components/WorkspaceSidebar";
import { getWorkspaceUser } from "@/lib/dashboard";

export default async function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const user = await getWorkspaceUser();

  return (
    <div className="min-h-dvh bg-background lg:flex">
      <WorkspaceSidebar
        user={{
          name: user.name,
          email: user.email,
        }}
      />

      <div className="min-w-0 flex-1">
        <main className="mx-auto w-full max-w-[1440px] px-5 py-7 sm:px-8 lg:px-10 lg:py-9">
          {children}
        </main>
      </div>
    </div>
  );
}
