"use client";

import type { ReactNode } from "react";
import { Sidebar } from "./shell/Sidebar";
import { MobileNavigation } from "./shell/MobileNavigation";
import { HeaderBar } from "./shell/HeaderBar";

export function AppShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <Sidebar />
      <div className="flex min-h-screen flex-col lg:pl-64">
        <HeaderBar title={title} subtitle={subtitle} />
        <main
          id="main-content"
          className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-10"
        >
          {children}
        </main>
      </div>
      <MobileNavigation />
    </div>
  );
}
