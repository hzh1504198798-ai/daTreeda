// src/core/storage.ts
import Dexie, { type Table } from 'dexie';
import type {
  ComponentDefinition,
  RuntimeDataRecord,
  UserConfig,
  IStorageAPI,
} from './types';
import { generateId } from '@/lib/uuid';
import { DEFAULT_CONFIG } from '@/lib/constants';

// ---- Helpers ----

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

// ---- Database ----

class DadaDB extends Dexie {
  components!: Table<ComponentDefinition, string>;
  runtimeData!: Table<RuntimeDataRecord, string>;
  config!: Table<{ key: string; value: unknown }, string>;

  constructor() {
    super('DadaDB');
    this.version(1).stores({
      components: 'id, name, enabled, createdAt',
      runtimeData: 'id, componentId, [componentId+key]',
      config: 'key',
    });
  }
}

export class StorageService implements IStorageAPI {
  private db: DadaDB;

  constructor() {
    this.db = new DadaDB();
  }

  // ---- Components ----

  async saveComponent(comp: ComponentDefinition): Promise<void> {
    await this.db.components.put(comp);
  }

  async getComponent(id: string): Promise<ComponentDefinition | undefined> {
    return this.db.components.get(id);
  }

  async getAllComponents(): Promise<ComponentDefinition[]> {
    return this.db.components.orderBy('createdAt').toArray();
  }

  async deleteComponent(id: string): Promise<void> {
    await this.db.components.delete(id);
    // Cascade: delete all runtime data for this component
    await this.db.runtimeData.where('componentId').equals(id).delete();
  }

  // ---- Runtime Data ----

  async setData(
    componentId: string,
    key: string,
    value: unknown,
    mimeType = 'application/json'
  ): Promise<void> {
    const existing = await this.db.runtimeData
      .where({ componentId, key })
      .first();

    const now = Date.now();
    if (existing) {
      await this.db.runtimeData.update(existing.id, {
        value,
        mimeType,
        updatedAt: now,
      });
    } else {
      await this.db.runtimeData.put({
        id: generateId(),
        componentId,
        key,
        value,
        mimeType,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  async getData(
    componentId: string,
    key: string
  ): Promise<RuntimeDataRecord | undefined> {
    return this.db.runtimeData.where({ componentId, key }).first();
  }

  async getAllData(componentId: string): Promise<RuntimeDataRecord[]> {
    return this.db.runtimeData.where('componentId').equals(componentId).toArray();
  }

  async deleteData(componentId: string, key: string): Promise<void> {
    const record = await this.db.runtimeData
      .where({ componentId, key })
      .first();
    if (record) {
      await this.db.runtimeData.delete(record.id);
    }
  }

  async deleteAllData(componentId: string): Promise<void> {
    await this.db.runtimeData.where('componentId').equals(componentId).delete();
  }

  // ---- Blob Storage ----
  // Blob contents are stored as base64 data URLs to guarantee round-trip
  // fidelity across all IndexedDB implementations (including fake-indexeddb).

  async setBlob(componentId: string, key: string, blob: Blob): Promise<void> {
    const dataUrl = await blobToDataUrl(blob);
    await this.setData(componentId, key, dataUrl, blob.type);
  }

  async getBlob(componentId: string, key: string): Promise<Blob | undefined> {
    const record = await this.getData(componentId, key);
    if (!record) return undefined;

    // Real browser path: native Blob survives structured clone
    if (record.value instanceof Blob) {
      return record.value;
    }

    // Base64 data URL path (works everywhere, including fake-indexeddb)
    if (typeof record.value === 'string' && record.value.startsWith('data:')) {
      const resp = await fetch(record.value);
      return resp.blob();
    }

    return undefined;
  }

  // ---- Config ----

  async getConfig(): Promise<UserConfig> {
    const entries = await this.db.config.toArray();
    const config: Record<string, unknown> = { ...DEFAULT_CONFIG };
    for (const entry of entries) {
      config[entry.key] = entry.value;
    }
    return config as unknown as UserConfig;
  }

  async updateConfig(partial: Partial<UserConfig>): Promise<void> {
    for (const [key, value] of Object.entries(partial)) {
      await this.db.config.put({ key, value });
    }
  }
}
