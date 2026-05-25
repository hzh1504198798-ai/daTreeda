import type { BusEvent, EventHandler, EventLogEntry, EventName } from './types';
import { generateId } from '@/lib/uuid';

interface Subscription {
  pattern: string;
  handler: EventHandler;
  regex: RegExp;
}

export class EventBus {
  private subscriptions: Map<string, Subscription[]> = new Map();
  private log: EventLogEntry[] = [];

  /**
   * Subscribe to events. Supports wildcards:
   *   "study:*" matches "study:topic-selected", "study:progress", etc.
   * Returns an unsubscribe function.
   */
  on(pattern: string, handler: EventHandler): () => void {
    const entryKey = `${pattern}:${handler.toString().slice(0, 50)}`;
    const regex = patternToRegex(pattern);

    const sub: Subscription = { pattern, handler, regex };

    if (!this.subscriptions.has(entryKey)) {
      this.subscriptions.set(entryKey, []);
    }
    this.subscriptions.get(entryKey)!.push(sub);

    return () => {
      const subs = this.subscriptions.get(entryKey);
      if (subs) {
        const idx = subs.indexOf(sub);
        if (idx !== -1) subs.splice(idx, 1);
        if (subs.length === 0) this.subscriptions.delete(entryKey);
      }
    };
  }

  /** Emit an event to all matching subscribers. */
  emit(name: EventName, payload: unknown, sourceComponentId: string): void {
    const event: BusEvent = {
      name,
      payload,
      sourceComponentId,
      timestamp: Date.now(),
    };

    // Log the event
    this.log.push({
      id: generateId(),
      eventName: name,
      sourceComponentId,
      payload,
      timestamp: event.timestamp,
    });

    // Deliver to matching subscribers
    for (const subs of this.subscriptions.values()) {
      for (const sub of subs) {
        if (sub.regex.test(name)) {
          try {
            sub.handler(event);
          } catch {
            // Swallow: one broken handler must not block others
          }
        }
      }
    }
  }

  /** Remove subscriptions matching a pattern. */
  clearPattern(pattern: string): void {
    for (const [key] of this.subscriptions) {
      if (key.startsWith(pattern)) {
        this.subscriptions.delete(key);
      }
    }
  }

  /** Get the event log. */
  getLog(): EventLogEntry[] {
    return this.log;
  }

  /** Clear event log. */
  clearLog(): void {
    this.log = [];
  }

  /** Remove subscriptions for a specific component ID pattern. */
  clearComponent(componentId: string): void {
    // No-op here — subscriptions are managed by component lifecycle via clearPattern.
    // Kept for API compatibility.
  }
}

function patternToRegex(pattern: string): RegExp {
  const escaped = pattern
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .replace('\\*', '.*');
  return new RegExp(`^${escaped}$`);
}
