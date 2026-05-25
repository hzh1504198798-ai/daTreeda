import { describe, it, expect, beforeEach } from 'vitest';
import 'fake-indexeddb/auto';
import { StorageService } from '@/core/storage';
import type { ComponentDefinition } from '@/core/types';
import { generateId } from '@/lib/uuid';

describe('StorageService', () => {
  let storage: StorageService;

  beforeEach(async () => {
    // Ensure test isolation by deleting any pre-existing database
    await new Promise<void>((resolve, reject) => {
      const req = indexedDB.deleteDatabase('DadaDB');
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
    storage = new StorageService();
  });

  it('saves and retrieves a component definition', async () => {
    const comp: ComponentDefinition = {
      id: generateId(),
      name: 'Test',
      description: 'A test component',
      code: 'export default function Test() { return <div>Hello</div>; }',
      declaredEvents: ['test:clicked'],
      subscribedEvents: ['other:changed'],
      position: { x: 0, y: 0, w: 4, h: 3 },
      enabled: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    await storage.saveComponent(comp);
    const retrieved = await storage.getComponent(comp.id);

    expect(retrieved).toBeDefined();
    expect(retrieved!.name).toBe('Test');
    expect(retrieved!.code).toContain('<div>Hello</div>');
  });

  it('returns all components', async () => {
    const c1 = makeComponent();
    const c2 = makeComponent();
    await storage.saveComponent(c1);
    await storage.saveComponent(c2);

    const all = await storage.getAllComponents();
    expect(all).toHaveLength(2);
  });

  it('deletes a component and its runtime data cascade', async () => {
    const comp = makeComponent();
    await storage.saveComponent(comp);
    await storage.setData(comp.id, 'tasks', [{ done: false }]);

    await storage.deleteComponent(comp.id);

    const retrieved = await storage.getComponent(comp.id);
    expect(retrieved).toBeUndefined();

    const data = await storage.getAllData(comp.id);
    expect(data).toHaveLength(0);
  });

  it('sets and gets runtime data for a component', async () => {
    const compId = generateId();
    await storage.setData(compId, 'notes', 'hello world', 'text/plain');

    const record = await storage.getData(compId, 'notes');
    expect(record).toBeDefined();
    expect(record!.value).toBe('hello world');
    expect(record!.mimeType).toBe('text/plain');
  });

  it('saves and retrieves a blob', async () => {
    const compId = generateId();
    const blob = new Blob(['binary data'], { type: 'application/octet-stream' });
    await storage.setBlob(compId, 'file', blob);

    const retrieved = await storage.getBlob(compId, 'file');
    expect(retrieved).toBeDefined();
    expect(await retrieved!.text()).toBe('binary data');
  });

  it('saves and retrieves user config', async () => {
    await storage.updateConfig({ theme: 'dark' });
    const config = await storage.getConfig();
    expect(config.theme).toBe('dark');
  });
});

function makeComponent(): ComponentDefinition {
  return {
    id: generateId(),
    name: 'C' + Math.random().toString(36).slice(2, 6),
    description: 'desc',
    code: 'export default function C() { return null; }',
    declaredEvents: [],
    subscribedEvents: [],
    position: { x: 0, y: 0, w: 4, h: 3 },
    enabled: true,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
}
