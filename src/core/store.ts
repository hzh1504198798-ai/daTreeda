// src/core/store.ts
import { create } from 'zustand';
import type {
  ComponentDefinition,
  EventLogEntry,
  GridPosition,
  UserConfig,
} from './types';
import { StorageService } from './storage';
import { EventBus } from './event-bus';
import { ComponentRegistry } from './registry';
import { DEFAULT_CONFIG } from '@/lib/constants';

interface AppStore {
  // Data
  components: ComponentDefinition[];
  eventLog: EventLogEntry[];
  config: UserConfig;
  isCreating: boolean;
  createError: string | null;

  // Services (instantiated once)
  storage: StorageService;
  bus: EventBus;
  registry: ComponentRegistry;

  // Actions — Components
  loadComponents: () => Promise<void>;
  addComponent: (comp: ComponentDefinition) => Promise<void>;
  removeComponent: (id: string) => Promise<void>;
  updateComponentPosition: (id: string, pos: GridPosition) => Promise<void>;
  setCreating: (v: boolean) => void;
  setCreateError: (err: string | null) => void;

  // Actions — Event Log
  addEventLogEntry: (entry: EventLogEntry) => void;
  clearEventLog: () => void;

  // Actions — Config
  loadConfig: () => Promise<void>;
  updateConfig: (partial: Partial<UserConfig>) => Promise<void>;
}

export const useStore = create<AppStore>((set, get) => {
  const storage = new StorageService();
  const bus = new EventBus();
  const registry = new ComponentRegistry();

  return {
    components: [],
    eventLog: [],
    config: DEFAULT_CONFIG,
    isCreating: false,
    createError: null,

    storage,
    bus,
    registry,

    // ---- Components ----

    loadComponents: async () => {
      const comps = await storage.getAllComponents();
      for (const comp of comps) {
        registry.register(comp);
      }
      set({ components: comps });
    },

    addComponent: async (comp) => {
      await storage.saveComponent(comp);
      registry.register(comp);
      set((s) => ({ components: [...s.components, comp] }));
    },

    removeComponent: async (id) => {
      // Unsubscribe all event listeners for this component
      const comp = registry.get(id);
      if (comp) {
        for (const pattern of comp.subscribedEvents) {
          bus.clearPattern(pattern);
        }
        registry.deregister(id);
      }
      await storage.deleteComponent(id);
      set((s) => ({
        components: s.components.filter((c) => c.id !== id),
      }));
    },

    updateComponentPosition: async (id, pos) => {
      registry.get(id);
      const comp = get().components.find((c) => c.id === id);
      if (!comp) return;
      const updated = { ...comp, position: pos, updatedAt: Date.now() };
      registry.register(updated);
      await storage.saveComponent(updated);
      set((s) => ({
        components: s.components.map((c) => (c.id === id ? updated : c)),
      }));
    },

    setCreating: (v) => set({ isCreating: v }),
    setCreateError: (err) => set({ createError: err }),

    // ---- Event Log ----

    addEventLogEntry: (entry) =>
      set((s) => ({ eventLog: [...s.eventLog, entry] })),

    clearEventLog: () => set({ eventLog: [] }),

    // ---- Config ----

    loadConfig: async () => {
      const config = await storage.getConfig();
      set({ config });
    },

    updateConfig: async (partial) => {
      await storage.updateConfig(partial);
      set((s) => ({ config: { ...s.config, ...partial } }));
    },
  };
});
