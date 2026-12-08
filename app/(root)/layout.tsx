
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
      <a
        href="#workspace-content"
        className="skip-link"
      >
        Skip to main content
      </a>

      <WorkspaceSidebar
        user={{
          name: user.name,
          email: user.email,
        }}
      />

      <div className="min-w-0 flex-1">
        <main
          id="workspace-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1440px] scroll-mt-20 px-4 py-6 focus:outline-none sm:px-6 sm:py-8 lg:px-8 lg:py-9 xl:px-10"
        >
          {children}
        </main>
      </div>
    </div>
  );
}