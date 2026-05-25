'use client';

import React from 'react';
import { Dashboard } from '@/ui/dashboard';
import { ComponentManager } from '@/ui/component-manager';
import { SettingsPanel } from '@/ui/settings-panel';

export default function Home() {
  return (
    <div className="h-screen flex flex-col">
      {/* Top bar */}
      <header className="flex items-center justify-between px-4 py-2 border-b bg-background shrink-0">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-bold">搭搭 Dada</h1>
          <ComponentManager />
        </div>
        <SettingsPanel />
      </header>

      {/* Dashboard area */}
      <main className="flex-1 min-h-0 bg-muted/20">
        <Dashboard />
      </main>
    </div>
  );
}
