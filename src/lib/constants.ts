// src/lib/constants.ts

// Whitelist of allowed npm packages in sandbox
export const ALLOWED_IMPORTS = new Set([
  'react',
  'react-dom',
  'react/jsx-runtime',
  'react/jsx-dev-runtime',
]);

// Dangerous modules to explicitly reject
export const BLOCKED_IMPORTS = new Set([
  'fs',
  'path',
  'child_process',
  'os',
  'crypto',
  'http',
  'https',
  'net',
  'tls',
  'dgram',
  'dns',
  'cluster',
  'worker_threads',
  'process',
  'module',
]);

// Default user config
import type { UserConfig } from '@/core/types';

export const DEFAULT_CONFIG: UserConfig = {
  activeModel: 'openai',
  modelKeys: {},
  theme: 'light',
  language: 'zh',
  layout: {
    cols: 12,
    gap: 16,
  },
};

export const DEFAULT_GRID_SIZE = { w: 4, h: 3, minW: 2, minH: 2 };

export const GENERATION_TIMEOUT_MS = 10000;
