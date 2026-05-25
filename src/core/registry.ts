import type { ComponentDefinition } from './types';

export class ComponentRegistry {
  private components: Map<string, ComponentDefinition> = new Map();

  register(comp: ComponentDefinition): void {
    this.components.set(comp.id, comp);
  }

  deregister(id: string): void {
    this.components.delete(id);
  }

  get(id: string): ComponentDefinition | undefined {
    return this.components.get(id);
  }

  getAll(): ComponentDefinition[] {
    return Array.from(this.components.values()).sort(
      (a, b) => a.createdAt - b.createdAt
    );
  }

  getAllDeclaredEvents(): string[] {
    const events = new Set<string>();
    for (const comp of this.components.values()) {
      for (const e of comp.declaredEvents) {
        events.add(e);
      }
    }
    return Array.from(events);
  }

  findSubscribersFor(eventName: string): ComponentDefinition[] {
    const matches: ComponentDefinition[] = [];
    for (const comp of this.components.values()) {
      if (comp.subscribedEvents.some(
        (s) => s === eventName || matchWildcard(s, eventName)
      )) {
        matches.push(comp);
      }
    }
    return matches;
  }
}

function matchWildcard(pattern: string, event: string): boolean {
  if (!pattern.includes('*')) return pattern === event;
  const prefix = pattern.replace('*', '');
  return event.startsWith(prefix);
}
