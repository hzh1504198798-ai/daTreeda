// src/core/types.ts

// ---- Component Definition ----
export interface ComponentDefinition {
  id: string;
  name: string;
  description: string;
  code: string;
  declaredEvents: string[];
  subscribedEvents: string[];
  position: GridPosition;
  enabled: boolean;
  createdAt: number;   // epoch ms
  updatedAt: number;   // epoch ms
}

export interface GridPosition {
  x: number;
  y: number;
  w: number;
  h: number;
}

// ---- Component Runtime Data ----
export interface RuntimeDataRecord {
  id: string;
  componentId: string;
  key: string;
  value: unknown;
  mimeType: string;  // e.g. "application/json", "image/png"
  createdAt: number;
  updatedAt: number;
}

// ---- Event Bus ----
export type EventName = string;  // "{domain}:{action}" e.g. "study:topic-selected"

export interface BusEvent {
  name: EventName;
  payload: unknown;
  sourceComponentId: string;
  timestamp: number;
}

export type EventHandler = (event: BusEvent) => void;

export interface EventLogEntry {
  id: string;
  eventName: EventName;
  sourceComponentId: string;
  payload: unknown;
  timestamp: number;
}

// ---- User Config ----
export interface UserConfig {
  activeModel: string;
  modelKeys: Record<string, string>;
  theme: 'light' | 'dark';
  language: string;
  layout: {
    cols: number;
    gap: number;
  };
}

// ---- Model Router ----
export type ModelProvider = 'openai' | 'anthropic' | 'deepseek';

export interface ModelConfig {
  provider: ModelProvider;
  modelId: string;
  apiKey: string;
}

// ---- Codegen Pipeline ----
export interface PipelineInput {
  userPrompt: string;
  existingEvents: string[];      // events declared by other components
  modelConfig: ModelConfig;
  componentName: string;
}

export interface PipelineOutput {
  success: boolean;
  code?: string;
  files?: Record<string, { code: string; hidden?: boolean; active?: boolean }>; // Sandpack files
  error?: string;
  errorStage?: 'extraction' | 'validation' | 'adaptation';
}

// ---- Storage API (interface for testability) ----
export interface IStorageAPI {
  saveComponent(comp: ComponentDefinition): Promise<void>;
  getComponent(id: string): Promise<ComponentDefinition | undefined>;
  getAllComponents(): Promise<ComponentDefinition[]>;
  deleteComponent(id: string): Promise<void>;

  setData(componentId: string, key: string, value: unknown, mimeType?: string): Promise<void>;
  getData(componentId: string, key: string): Promise<RuntimeDataRecord | undefined>;
  getAllData(componentId: string): Promise<RuntimeDataRecord[]>;
  deleteData(componentId: string, key: string): Promise<void>;
  deleteAllData(componentId: string): Promise<void>;

  setBlob(componentId: string, key: string, blob: Blob): Promise<void>;
  getBlob(componentId: string, key: string): Promise<Blob | undefined>;

  getConfig(): Promise<UserConfig>;
  updateConfig(partial: Partial<UserConfig>): Promise<void>;
}
