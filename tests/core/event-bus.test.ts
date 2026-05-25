import { describe, it, expect, beforeEach, vi } from 'vitest';
import { EventBus } from '@/core/event-bus';
import type { EventLogEntry } from '@/core/types';

describe('EventBus', () => {
  let bus: EventBus;

  beforeEach(() => {
    bus = new EventBus();
  });

  it('delivers emitted events to subscribers', () => {
    const handler = vi.fn();
    bus.on('study:topic-selected', handler);

    bus.emit('study:topic-selected', { topic: 'Math' }, 'comp-1');

    expect(handler).toHaveBeenCalledTimes(1);
    const event = handler.mock.calls[0][0];
    expect(event.name).toBe('study:topic-selected');
    expect(event.payload).toEqual({ topic: 'Math' });
    expect(event.sourceComponentId).toBe('comp-1');
  });

  it('supports wildcard subscriptions', () => {
    const handler = vi.fn();
    bus.on('study:*', handler);

    bus.emit('study:topic-selected', {}, 'comp-1');
    bus.emit('study:progress-updated', {}, 'comp-1');
    bus.emit('video:started', {}, 'comp-2');

    expect(handler).toHaveBeenCalledTimes(2);
  });

  it('does not deliver to unsubscribed handlers', () => {
    const handler = vi.fn();
    const unsub = bus.on('study:topic-selected', handler);
    unsub();

    bus.emit('study:topic-selected', {}, 'comp-1');
    expect(handler).not.toHaveBeenCalled();
  });

  it('isolates errors in handlers — one broken handler does not block others', () => {
    const goodHandler = vi.fn();
    const badHandler = vi.fn(() => {
      throw new Error('boom');
    });

    bus.on('test:event', badHandler);
    bus.on('test:event', goodHandler);

    expect(() => bus.emit('test:event', {}, 'comp-1')).not.toThrow();
    expect(goodHandler).toHaveBeenCalledTimes(1);
  });

  it('logs events for traceability', () => {
    bus.emit('study:topic-selected', { topic: 'Math' }, 'comp-1');

    const log = bus.getLog();
    expect(log).toHaveLength(1);
    expect(log[0].eventName).toBe('study:topic-selected');
  });

  it('clears all subscriptions for a component (on destroy)', () => {
    const handler = vi.fn();
    bus.on('study:*', handler);
    bus.on('video:*', handler);

    bus.clearComponent('comp-1');

    bus.emit('study:topic-selected', {}, 'comp-2');
    bus.emit('video:started', {}, 'comp-2');
    expect(handler).toHaveBeenCalledTimes(2);
  });
});
