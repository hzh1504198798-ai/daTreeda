import { describe, it, expect, beforeEach } from 'vitest';
import { ComponentRegistry } from '@/core/registry';
import type { ComponentDefinition } from '@/core/types';

describe('ComponentRegistry', () => {
  let registry: ComponentRegistry;
  let comp: ComponentDefinition;

  beforeEach(() => {
    registry = new ComponentRegistry();
    comp = {
      id: 'c1',
      name: 'Study Planner',
      description: 'Plan your studies',
      code: 'export default function() { return null; }',
      declaredEvents: ['study:topic-selected'],
      subscribedEvents: [],
      position: { x: 0, y: 0, w: 4, h: 3 },
      enabled: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
  });

  it('registers and retrieves a component', () => {
    registry.register(comp);
    expect(registry.get('c1')).toEqual(comp);
    expect(registry.getAll()).toHaveLength(1);
  });

  it('deregisters a component', () => {
    registry.register(comp);
    registry.deregister('c1');
    expect(registry.get('c1')).toBeUndefined();
  });

  it('finds declared events across all components', () => {
    registry.register(comp);
    const comp2 = { ...comp, id: 'c2', declaredEvents: ['video:started'] };
    registry.register(comp2);
    const allEvents = registry.getAllDeclaredEvents();
    expect(allEvents).toContain('study:topic-selected');
    expect(allEvents).toContain('video:started');
  });

  it('finds components subscribed to a given event', () => {
    const comp2 = { ...comp, id: 'c2', subscribedEvents: ['study:topic-selected'] };
    registry.register(comp);
    registry.register(comp2);
    const subs = registry.findSubscribersFor('study:topic-selected');
    expect(subs).toHaveLength(1);
    expect(subs[0].id).toBe('c2');
  });

  it('returns all components sorted by creation time', () => {
    const older = { ...comp, id: 'older', createdAt: 1000 };
    const newer = { ...comp, id: 'newer', createdAt: 2000 };
    registry.register(newer);
    registry.register(older);
    const all = registry.getAll();
    expect(all[0].id).toBe('older');
    expect(all[1].id).toBe('newer');
  });
});
