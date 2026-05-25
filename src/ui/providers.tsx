// src/ui/providers.tsx
'use client';

import React, { useEffect } from 'react';
import { useStore } from '@/core/store';

export function AppProviders({ children }: { children: React.ReactNode }) {
  const loadComponents = useStore((s) => s.loadComponents);
  const loadConfig = useStore((s) => s.loadConfig);
  const config = useStore((s) => s.config);

  // Load persisted data on mount
  useEffect(() => {
    loadComponents();
    loadConfig();
  }, [loadComponents, loadConfig]);

  // Apply theme
  useEffect(() => {
    const root = document.documentElement;
    if (config.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [config.theme]);

  return <>{children}</>;
}
