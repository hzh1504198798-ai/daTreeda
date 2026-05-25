// src/ui/component-card.tsx
'use client';

import React from 'react';
import type { ComponentDefinition } from '@/core/types';
import { SandboxRuntime } from '@/sandbox/sandbox-runtime';
import { useStore } from '@/core/store';

interface ComponentCardProps {
  component: ComponentDefinition;
}

export function ComponentCard({ component }: ComponentCardProps) {
  const removeComponent = useStore((s) => s.removeComponent);

  return (
    <div className="flex flex-col h-full">
      {/* Header / drag handle */}
      <div className="drag-handle flex items-center justify-between px-3 py-1.5 bg-muted/50 border-b cursor-move select-none">
        <span className="text-xs font-medium truncate">{component.name}</span>
        <button
          onClick={(e) => {
            e.stopPropagation();
            removeComponent(component.id);
          }}
          className="text-muted-foreground hover:text-destructive transition-colors text-xs px-1"
          aria-label={`Delete ${component.name}`}
        >
          ✕
        </button>
      </div>

      {/* Sandbox body */}
      <div className="flex-1 min-h-0">
        <SandboxRuntime component={component} />
      </div>
    </div>
  );
}
