// tests/integration/app.test.tsx
import { describe, it, expect } from 'vitest';
import { EventBus } from '@/core/event-bus';
import { ComponentRegistry } from '@/core/registry';
import { extractCode } from '@/pipeline/code-extractor';
import { validateCode } from '@/pipeline/code-validator';
import { generateBusShim, generateStorageShim } from '@/sandbox/shims';
import type { ComponentDefinition } from '@/core/types';

describe('Integration: Core + Pipeline + Sandbox', () => {
  it('full component lifecycle: create → bus communication → delete', () => {
    // 1. Create two components
    const bus = new EventBus();
    const registry = new ComponentRegistry();

    const studyPlanner: ComponentDefinition = {
      id: 'comp-study',
      name: 'Study Planner',
      description: 'Plan studies',
      code: 'export default function App({ bus, storage }) { return null; }',
      declaredEvents: ['study:topic-selected'],
      subscribedEvents: [],
      position: { x: 0, y: 0, w: 4, h: 3 },
      enabled: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    const videoPlayer: ComponentDefinition = {
      id: 'comp-video',
      name: 'Video Player',
      description: 'Play videos',
      code: 'export default function App({ bus, storage }) { return null; }',
      declaredEvents: ['video:started'],
      subscribedEvents: ['study:topic-selected'],
      position: { x: 4, y: 0, w: 4, h: 3 },
      enabled: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    registry.register(studyPlanner);
    registry.register(videoPlayer);

    // 2. Verify event discovery
    expect(registry.getAllDeclaredEvents()).toContain('study:topic-selected');
    expect(registry.getAllDeclaredEvents()).toContain('video:started');

    // 3. Subscribe video player to study events
    let receivedEvent: any = null;
    bus.on('study:topic-selected', (event) => {
      receivedEvent = event;
    });

    // 4. Emit from study planner
    bus.emit('study:topic-selected', { topic: 'Algebra' }, 'comp-study');

    expect(receivedEvent).not.toBeNull();
    expect(receivedEvent.payload.topic).toBe('Algebra');
    expect(receivedEvent.sourceComponentId).toBe('comp-study');

    // 5. Delete component and verify cleanup
    registry.deregister('comp-study');
    expect(registry.get('comp-study')).toBeUndefined();
  });

  it('code extractor → validator pipeline works end-to-end', () => {
    const llmOutput = `
Here is your component:

\`\`\`jsx
import React, { useState } from 'react';

export default function Counter() {
  const [count, setCount] = useState(0);
  return (
    <div style={{ padding: 20 }}>
      <h2>Counter: {count}</h2>
      <button onClick={() => setCount(count + 1)}>+1</button>
    </div>
  );
}
\`\`\`
`;

    const extracted = extractCode(llmOutput);
    expect(extracted).toContain('export default function Counter()');

    const validation = validateCode(extracted);
    expect(validation.valid).toBe(true);
  });

  it('generated shims contain component ID', () => {
    const busShim = generateBusShim('test-id-123');
    expect(busShim).toContain('test-id-123');
    expect(busShim).toContain('DADA_BUS_EMIT');

    const storageShim = generateStorageShim('test-id-123');
    expect(storageShim).toContain('test-id-123');
    expect(storageShim).toContain('DADA_STORAGE_SET');
  });
});
