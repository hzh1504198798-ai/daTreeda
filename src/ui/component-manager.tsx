// src/ui/component-manager.tsx
'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useStore } from '@/core/store';
import { CreateDialog } from './create-dialog';

export function ComponentManager() {
  const [createOpen, setCreateOpen] = useState(false);
  const components = useStore((s) => s.components);
  const removeComponent = useStore((s) => s.removeComponent);

  return (
    <>
      <Sheet>
        <SheetTrigger
          render={
            <Button variant="outline" size="sm">
              Components ({components.length})
            </Button>
          }
        />
        <SheetContent side="left" className="w-80">
          <SheetHeader>
            <SheetTitle>My Components</SheetTitle>
          </SheetHeader>

          <div className="mt-4 space-y-4">
            <Button
              onClick={() => setCreateOpen(true)}
              className="w-full"
            >
              + New Component
            </Button>

            <ScrollArea className="h-[calc(100vh-12rem)]">
              <div className="space-y-2">
                {components.map((comp) => (
                  <div
                    key={comp.id}
                    className="flex items-center justify-between p-3 rounded-md border bg-card"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{comp.name}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {comp.description.slice(0, 60)}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeComponent(comp.id)}
                      className="text-muted-foreground hover:text-destructive ml-2"
                    >
                      ✕
                    </Button>
                  </div>
                ))}

                {components.length === 0 && (
                  <p className="text-sm text-muted-foreground text-center py-8">
                    No components yet. Create your first one!
                  </p>
                )}
              </div>
            </ScrollArea>
          </div>
        </SheetContent>
      </Sheet>

      <CreateDialog open={createOpen} onOpenChange={setCreateOpen} />
    </>
  );
}
