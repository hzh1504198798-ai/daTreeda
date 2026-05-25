// src/ui/settings-panel.tsx
'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { useStore } from '@/core/store';

export function SettingsPanel() {
  const config = useStore((s) => s.config);
  const updateConfig = useStore((s) => s.updateConfig);

  const [openaiKey, setOpenaiKey] = useState(config.modelKeys['openai'] || '');
  const [anthropicKey, setAnthropicKey] = useState(config.modelKeys['anthropic'] || '');
  const [deepseekKey, setDeepseekKey] = useState(config.modelKeys['deepseek'] || '');
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    await updateConfig({
      modelKeys: {
        openai: openaiKey,
        anthropic: anthropicKey,
        deepseek: deepseekKey,
      },
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <Sheet>
      <SheetTrigger
        render={
          <Button variant="ghost" size="sm">
            Settings
          </Button>
        }
      />
      <SheetContent side="right" className="w-80">
        <SheetHeader>
          <SheetTitle>Settings</SheetTitle>
        </SheetHeader>

        <div className="mt-4 space-y-6">
          {/* Model Selection */}
          <div>
            <label className="text-sm font-medium">Active Model</label>
            <select
              className="w-full mt-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={config.activeModel}
              onChange={(e) => updateConfig({ activeModel: e.target.value })}
            >
              <option value="openai">OpenAI (GPT-4o)</option>
              <option value="anthropic">Anthropic (Claude)</option>
              <option value="deepseek">DeepSeek</option>
            </select>
          </div>

          {/* API Keys */}
          <div className="space-y-3">
            <label className="text-sm font-medium">API Keys</label>
            <div>
              <label className="text-xs text-muted-foreground">OpenAI</label>
              <Input
                type="password"
                placeholder="sk-..."
                value={openaiKey}
                onChange={(e) => setOpenaiKey(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">Anthropic</label>
              <Input
                type="password"
                placeholder="sk-ant-..."
                value={anthropicKey}
                onChange={(e) => setAnthropicKey(e.target.value)}
              />
            </div>
            <div>
              <label className="text-xs text-muted-foreground">DeepSeek</label>
              <Input
                type="password"
                placeholder="sk-..."
                value={deepseekKey}
                onChange={(e) => setDeepseekKey(e.target.value)}
              />
            </div>
          </div>

          {/* Theme */}
          <div>
            <label className="text-sm font-medium">Theme</label>
            <select
              className="w-full mt-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
              value={config.theme}
              onChange={(e) =>
                updateConfig({ theme: e.target.value as 'light' | 'dark' })
              }
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>

          <Button onClick={handleSave} className="w-full">
            {saved ? 'Saved!' : 'Save Settings'}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
