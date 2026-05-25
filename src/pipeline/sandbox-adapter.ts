// src/pipeline/sandbox-adapter.ts
import type { ComponentDefinition } from '@/core/types';

interface SandpackFiles {
  [path: string]: {
    code: string;
    hidden?: boolean;
    active?: boolean;
  };
}

/**
 * Wraps generated component code into Sandpack-compatible file structure.
 * Injects event bus and storage shims that bridge to the host platform.
 */
export function adaptForSandbox(
  comp: ComponentDefinition
): SandpackFiles {
  const componentCode = wrapComponent(comp);

  return {
    '/App.jsx': {
      code: componentCode,
      active: true,
    },
    '/bus-shim.js': {
      code: BUS_SHIM.replace(/__COMPONENT_ID__/g, comp.id),
      hidden: true,
    },
    '/storage-shim.js': {
      code: STORAGE_SHIM.replace(/__COMPONENT_ID__/g, comp.id),
      hidden: true,
    },
    '/index.js': {
      code: INDEX_CODE,
      hidden: true,
    },
  };
}

function wrapComponent(comp: ComponentDefinition): string {
  return `
import React from 'react';
import bus from './bus-shim';
import storage from './storage-shim';

// ---- Generated Component ----
${comp.code}

// ---- Export ----
export default function Wrapped() {
  return <App bus={bus} storage={storage} />;
}
`.trim();
}

const BUS_SHIM = `
// Event bus shim — bridges sandbox to host platform
const listeners = new Map();

const bus = {
  emit(name, payload) {
    window.parent.postMessage({
      type: 'DADA_BUS_EMIT',
      componentId: '__COMPONENT_ID__',
      name,
      payload,
    }, '*');
  },

  on(name, handler) {
    if (!listeners.has(name)) listeners.set(name, []);
    listeners.get(name).push(handler);
    return () => {
      const arr = listeners.get(name);
      if (arr) {
        const idx = arr.indexOf(handler);
        if (idx !== -1) arr.splice(idx, 1);
      }
    };
  },

  _receive(event) {
    const arr = listeners.get(event.name);
    if (arr) {
      arr.forEach((fn) => {
        try { fn(event); } catch {}
      });
    }
    // Wildcard matching
    for (const [pattern, handlers] of listeners) {
      if (pattern.includes('*')) {
        const prefix = pattern.replace('*', '');
        if (event.name.startsWith(prefix)) {
          handlers.forEach((fn) => {
            try { fn(event); } catch {}
          });
        }
      }
    }
  },
};

// Listen for events from host
window.addEventListener('message', (e) => {
  if (e.data?.type === 'DADA_BUS_EVENT') {
    bus._receive(e.data);
  }
});

export default bus;
`;

const STORAGE_SHIM = `
// Storage shim — bridges sandbox to host IndexedDB
const storage = {
  async set(key, value) {
    window.parent.postMessage({
      type: 'DADA_STORAGE_SET',
      componentId: '__COMPONENT_ID__',
      key,
      value,
    }, '*');
  },

  async get(key) {
    return new Promise((resolve) => {
      const handler = (e) => {
        if (e.data?.type === 'DADA_STORAGE_RESULT' && e.data.key === key) {
          window.removeEventListener('message', handler);
          resolve(e.data.value);
        }
      };
      window.addEventListener('message', handler);
      window.parent.postMessage({
        type: 'DADA_STORAGE_GET',
        componentId: '__COMPONENT_ID__',
        key,
      }, '*');
    });
  },
};

export default storage;
`;

const INDEX_CODE = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

const root = createRoot(document.getElementById('root'));
root.render(<App />);
`;
