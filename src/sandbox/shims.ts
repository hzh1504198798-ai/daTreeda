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

/**
 * Generate the data proxy shim for a specific component.
 * Injects a `data` global that lets sandbox code fetch external data via the host proxy.
 */
export function generateDataShim(componentId: string): string {
  return `
const DATA_COMPONENT_ID = '${componentId}';
const dataPending = new Map();

const data = {
  /**
   * Fetch external data through the host proxy.
   * @param {string} path - e.g. "/stats/catalog", "/stats/indicators?cid=xxx"
   * @param {object} [options] - { method: 'GET'|'POST', body: any }
   */
  get(path, options) {
    return new Promise((resolve, reject) => {
      const requestId = 'data_' + Math.random().toString(36).slice(2) + '_' + Date.now();
      dataPending.set(requestId, { resolve, reject });
      window.parent.postMessage(JSON.stringify({
        type: 'DADA_DATA_FETCH',
        componentId: DATA_COMPONENT_ID,
        path,
        method: options?.method || 'GET',
        body: options?.body || null,
        requestId,
      }), '*');
    });
  },

  /** Convenience: POST JSON body */
  post(path, body) {
    return data.get(path, { method: 'POST', body });
  },
};

window.addEventListener('message', (e) => {
  try {
    const msg = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
    if (msg?.type === 'DADA_DATA_RESULT') {
      const pending = dataPending.get(msg.requestId);
      if (pending) {
        dataPending.delete(msg.requestId);
        if (msg.success) {
          pending.resolve(msg.data);
        } else {
          pending.reject(new Error(msg.error || 'Data request failed'));
        }
      }
    }
  } catch {}
});

export default data;
`;
}
