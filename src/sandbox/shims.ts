/**
 * Generate the bus shim code for a specific component.
 * Injected into Sandpack's files configuration.
 */
export function generateBusShim(componentId: string): string {
  return `
const listeners = new Map();
const COMPONENT_ID = '${componentId}';

const bus = {
  emit(name, payload) {
    window.parent.postMessage(JSON.stringify({
      type: 'DADA_BUS_EMIT',
      componentId: COMPONENT_ID,
      name,
      payload,
    }), '*');
  },

  on(pattern, handler) {
    const key = pattern + '_' + Math.random().toString(36).slice(2);
    if (!listeners.has(key)) {
      const wrapped = (event) => {
        // Match exact or wildcard
        if (pattern.includes('*')) {
          const prefix = pattern.replace('*', '');
          if (event.name.startsWith(prefix)) {
            handler(event);
          }
        } else if (event.name === pattern) {
          handler(event);
        }
      };
      listeners.set(key, { pattern, handler, wrapped });
    }
    return () => { listeners.delete(key); };
  },

  _handleIncoming(event) {
    for (const [, sub] of listeners) {
      try { sub.wrapped(event); } catch {}
    }
  },
};

window.addEventListener('message', (e) => {
  try {
    const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
    if (data?.type === 'DADA_BUS_EVENT') {
      bus._handleIncoming(data);
    }
  } catch {}
});

export default bus;
`;
}

/**
 * Generate the storage shim code for a specific component.
 */
export function generateStorageShim(componentId: string): string {
  return `
const COMPONENT_ID = '${componentId}';
const pending = new Map();

const storage = {
  set(key, value) {
    window.parent.postMessage(JSON.stringify({
      type: 'DADA_STORAGE_SET',
      componentId: COMPONENT_ID,
      key,
      value,
    }), '*');
    return Promise.resolve();
  },

  get(key) {
    return new Promise((resolve) => {
      const requestId = COMPONENT_ID + '_' + key + '_' + Date.now();
      pending.set(requestId, resolve);
      window.parent.postMessage(JSON.stringify({
        type: 'DADA_STORAGE_GET',
        componentId: COMPONENT_ID,
        key,
        requestId,
      }), '*');
    });
  },
};

window.addEventListener('message', (e) => {
  try {
    const data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
    if (data?.type === 'DADA_STORAGE_RESULT') {
      const resolve = pending.get(data.requestId);
      if (resolve) {
        pending.delete(data.requestId);
        resolve(data.value);
      }
    }
  } catch {}
});

export default storage;
`;
}
