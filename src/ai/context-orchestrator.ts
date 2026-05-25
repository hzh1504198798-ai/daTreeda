// src/ai/context-orchestrator.ts
import type { ComponentDefinition } from '@/core/types';

interface OrchestrationContext {
  existingComponents: ComponentDefinition[];
  targetComponentName: string;
  userDescription: string;
}

interface OrchestrationOutput {
  systemPrompt: string;
  userPrompt: string;
}

export class ContextOrchestrator {
  build(ctx: OrchestrationContext): OrchestrationOutput {
    const availableEvents = this.collectEvents(ctx.existingComponents);

    const systemPrompt = this.buildSystemPrompt(availableEvents);
    const userPrompt = this.buildUserPrompt(ctx);

    return { systemPrompt, userPrompt };
  }

  private collectEvents(components: ComponentDefinition[]): string[] {
    const events = new Set<string>();
    for (const comp of components) {
      for (const e of comp.declaredEvents) {
        events.add(e);
      }
    }
    return Array.from(events);
  }

  private buildSystemPrompt(availableEvents: string[]): string {
    const eventsSection =
      availableEvents.length > 0
        ? `\n\nAvailable events from other components (you can subscribe to these):\n${availableEvents.map((e) => `  - ${e}`).join('\n')}`
        : '\n\nNo other components exist yet. You are the first component.';

    return `You are an expert React developer. Generate a complete, self-contained React component based on the user's requirements.

RULES:
- Only use React (import { useState, useEffect } from 'react')
- Use only inline styles or a simple style object — no external CSS files
- The component MUST export default
- You have access to these global APIs:
  * bus.emit(eventName, payload) — emit an event to other components
  * bus.on(eventName, handler) — subscribe to events from other components (handler receives { name, payload, sourceComponentId, timestamp })
  * storage.set(key, value) and storage.get(key) — persist data locally
- Event names MUST follow the format "domain:action" (e.g. "study:topic-selected")
- Do NOT use fetch(), XMLHttpRequest, localStorage, IndexedDB directly
- Do NOT import from 'fs', 'path', 'child_process', or any Node.js module${eventsSection}`;
  }

  private buildUserPrompt(ctx: OrchestrationContext): string {
    return `Create a React component named "${ctx.targetComponentName}" that does the following:

${ctx.userDescription}

Return ONLY the complete React component code inside a markdown code block labeled "jsx".`;
  }
}
