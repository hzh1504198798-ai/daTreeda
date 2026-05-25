// src/ui/create-dialog.tsx
'use client';

import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useStore } from '@/core/store';
import { generateId } from '@/lib/uuid';
import { DEFAULT_GRID_SIZE } from '@/lib/constants';

interface CreateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CreateDialog({ open, onOpenChange }: CreateDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const addComponent = useStore((s) => s.addComponent);
  const components = useStore((s) => s.components);
  const registry = useStore((s) => s.registry);
  const config = useStore((s) => s.config);

  const existingEvents = registry.getAllDeclaredEvents();

  const handleCreate = async () => {
    if (!name.trim() || !description.trim()) return;

    setIsGenerating(true);
    setError(null);

    try {
      const activeKey = config.modelKeys[config.activeModel];
      if (!activeKey) {
        setError('No API key configured. Please add one in Settings.');
        setIsGenerating(false);
        return;
      }

      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userPrompt: description,
          existingEvents,
          provider: config.activeModel,
          apiKey: activeKey,
          modelId: config.activeModel === 'openai' ? 'gpt-4o' : 'claude-sonnet-4-6',
          componentName: name,
        }),
      });

      const result = await res.json();

      if (result.success) {
        await addComponent({
          id: generateId(),
          name,
          description,
          code: result.code!,
          declaredEvents: [],
          subscribedEvents: [],
          position: {
            x: (components.length * 2) % 12,
            y: Infinity,
            ...DEFAULT_GRID_SIZE,
          },
          enabled: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        });

        setName('');
        setDescription('');
        onOpenChange(false);
      } else {
        setError(result.error || 'Generation failed.');
      }
    } catch (e) {
      setError(`Network error: ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Component</DialogTitle>
          <DialogDescription>
            Describe what you want the component to do. AI will generate the code.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium">Name</label>
            <Input
              placeholder="e.g. Study Planner"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div>
            <label className="text-sm font-medium">Description</label>
            <textarea
              className="w-full min-h-[100px] rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              placeholder="Describe the component functionality in detail. For example: A study planner that lets me add subjects, set goals, and track daily progress. When a topic is selected, emit a 'study:topic-selected' event."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          {error && (
            <div className="text-sm text-destructive bg-destructive/10 rounded p-2">
              {error}
            </div>
          )}

          <Button
            onClick={handleCreate}
            disabled={isGenerating || !name.trim() || !description.trim()}
            className="w-full"
          >
            {isGenerating ? 'Generating...' : 'Generate Component'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
