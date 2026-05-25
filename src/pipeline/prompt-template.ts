interface PromptInput {
  componentName: string;
  userDescription: string;
  existingEvents: string[];
}

interface PromptOutput {
  systemPrompt: string;
  userPrompt: string;
}

const SYSTEM_TEMPLATE = `You are an expert React developer. Generate a complete, self-contained React component.

RULES:
- Use only React (import { useState, useEffect, useCallback } from 'react')
- Use inline styles (style={{...}}) — no external CSS
- The component MUST have a default export
- Available globals:
  * bus.emit(name, payload) — emit event
  * bus.on(name, handler) — subscribe to event; handler gets { name, payload, sourceComponentId, timestamp }
  * storage.set(key, value) and storage.get(key) — persist data (returns Promise for get)
- Event naming: "domain:action" (e.g. "study:topic-selected")
- Do NOT use: fetch(), XMLHttpRequest, localStorage, IndexedDB, eval(), new Function()
- Do NOT import from Node.js modules (fs, path, child_process, etc.)
{{existingEvents}}

Return ONLY the component code in a markdown code block labeled "jsx".`;

export function buildSystemPrompt(existingEvents: string[]): string {
  let eventsSection: string;
  if (existingEvents.length > 0) {
    eventsSection = `\nAvailable events from other components you can subscribe to:\n${existingEvents.map((e) => `  - ${e}`).join('\n')}`;
  } else {
    eventsSection = '\nNo other components exist yet.';
  }
  return SYSTEM_TEMPLATE.replace('{{existingEvents}}', eventsSection);
}

export function buildUserPrompt(input: PromptInput): string {
  return `Create a React component named "${input.componentName}".

Description: ${input.userDescription}

Return ONLY the code inside a \`\`\`jsx code block.`;
}
