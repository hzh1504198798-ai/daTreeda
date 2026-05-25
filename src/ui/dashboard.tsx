// src/ui/dashboard.tsx
'use client';

import React, { useCallback } from 'react';
import GridLayout from 'react-grid-layout';
import type { Layout } from 'react-grid-layout';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';
import { useStore } from '@/core/store';
import { ComponentCard } from './component-card';

export function Dashboard() {
  const components = useStore((s) => s.components);
  const updateComponentPosition = useStore((s) => s.updateComponentPosition);
  const config = useStore((s) => s.config);

  const layout = components
    .filter((c) => c.enabled)
    .map((c) => ({
      i: c.id,
      x: c.position.x,
      y: c.position.y,
      w: c.position.w,
      h: c.position.h,
      minW: 2,
      minH: 2,
    }));

  const handleLayoutChange = useCallback(
    (newLayout: Layout[]) => {
      for (const item of newLayout) {
        updateComponentPosition(item.i, {
          x: item.x,
          y: item.y,
          w: item.w,
          h: item.h,
        });
      }
    },
    [updateComponentPosition]
  );

  if (components.length === 0) {
    return (
      <div className="flex-1 flex items-center justify-center h-full">
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-semibold text-muted-foreground">
            No components yet
          </h2>
          <p className="text-muted-foreground">
            Create your first AI-powered component to get started.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-auto p-4">
      <GridLayout
        className="layout"
        layout={layout}
        cols={config.layout.cols}
        rowHeight={100}
        width={1200}
        margin={[config.layout.gap, config.layout.gap]}
        onLayoutChange={handleLayoutChange}
        draggableHandle=".drag-handle"
        isResizable
        isDraggable
      >
        {components
          .filter((c) => c.enabled)
          .map((comp) => (
            <div key={comp.id} className="bg-card rounded-lg border shadow-sm overflow-hidden">
              <ComponentCard component={comp} />
            </div>
          ))}
      </GridLayout>
    </div>
  );
}
