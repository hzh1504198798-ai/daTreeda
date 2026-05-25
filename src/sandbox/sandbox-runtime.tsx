'use client';

import React, { useCallback, useEffect } from 'react';
import {
  SandpackProvider,
  SandpackPreview,
} from '@codesandbox/sandpack-react';
import type { ComponentDefinition } from '@/core/types';
import { generateBusShim, generateStorageShim, generateDataShim } from './shims';
import { useStore } from '@/core/store';

interface SandboxRuntimeProps {
  component: ComponentDefinition;
}

export function SandboxRuntime({ component }: SandboxRuntimeProps) {
  const bus = useStore((s) => s.bus);
  const storage = useStore((s) => s.storage);

  const files = buildFiles(component);

  // Listen for messages from sandbox
  const handleMessage = useCallback(
    async (e: MessageEvent) => {
      let data: Record<string, unknown>;
      try {
        data = typeof e.data === 'string' ? JSON.parse(e.data) : e.data;
      } catch {
        return;
      }

      if (typeof data?.type !== 'string' || !(data.type as string).startsWith('DADA_')) return;

      switch (data.type) {
        case 'DADA_BUS_EMIT': {
          bus.emit(data.name as string, data.payload, data.componentId as string);
          const store = useStore.getState();
          store.addEventLogEntry({
            id: (data.componentId as string) + '_' + Date.now(),
            eventName: data.name as string,
            sourceComponentId: data.componentId as string,
            payload: data.payload,
            timestamp: Date.now(),
          });
          break;
        }
        case 'DADA_STORAGE_SET': {
          await storage.setData(data.componentId as string, data.key as string, data.value);
          break;
        }
        case 'DADA_STORAGE_GET': {
          const record = await storage.getData(data.componentId as string, data.key as string);
          // Send result back to sandbox
          document.querySelectorAll('iframe').forEach((iframe) => {
            try {
              iframe.contentWindow?.postMessage(
                JSON.stringify({
                  type: 'DADA_STORAGE_RESULT',
                  key: data.key,
                  requestId: data.requestId,
                  value: record?.value ?? null,
                }),
                '*'
              );
            } catch {
              // ignore
            }
          });
          break;
        }
        case 'DADA_DATA_FETCH': {
          const fetchPath = data.path as string;
          const fetchMethod = (data.method as string) || 'GET';
          const fetchBody = data.body;
          const fetchRequestId = data.requestId as string;

          try {
            const url = `/api/data/${fetchPath.replace(/^\//, '')}`;
            const fetchOptions: RequestInit = {
              method: fetchMethod,
              headers: { 'Content-Type': 'application/json' },
            };
            if (fetchMethod === 'POST' && fetchBody) {
              fetchOptions.body = JSON.stringify(fetchBody);
            }
            const res = await fetch(url, fetchOptions);
            const json = await res.json();
            document.querySelectorAll('iframe').forEach((iframe) => {
              try {
                iframe.contentWindow?.postMessage(
                  JSON.stringify({
                    type: 'DADA_DATA_RESULT',
                    requestId: fetchRequestId,
                    success: json.success ?? true,
                    data: json.data ?? json,
                    error: json.error,
                  }),
                  '*'
                );
              } catch {}
            });
          } catch (err) {
            document.querySelectorAll('iframe').forEach((iframe) => {
              try {
                iframe.contentWindow?.postMessage(
                  JSON.stringify({
                    type: 'DADA_DATA_RESULT',
                    requestId: fetchRequestId,
                    success: false,
                    error: err instanceof Error ? err.message : String(err),
                  }),
                  '*'
                );
              } catch {}
            });
          }
          break;
        }
      }
    },
    [bus, storage]
  );

  useEffect(() => {
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [handleMessage]);

  // Forward events from bus into sandbox
  useEffect(() => {
    const unsubs: (() => void)[] = [];
    for (const pattern of component.subscribedEvents) {
      const unsub = bus.on(pattern, (event) => {
        document.querySelectorAll('iframe').forEach((iframe) => {
          try {
            iframe.contentWindow?.postMessage(
              JSON.stringify({
                type: 'DADA_BUS_EVENT',
                name: event.name,
                payload: event.payload,
                sourceComponentId: event.sourceComponentId,
                timestamp: event.timestamp,
              }),
              '*'
            );
          } catch {}
        });
      });
      unsubs.push(unsub);
    }
    return () => unsubs.forEach((fn) => fn());
  }, [component.subscribedEvents, component.id, bus]);

  if (!component.enabled) {
    return (
      <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
        Component disabled
      </div>
    );
  }

  return (
    <div className="w-full h-full">
      <SandpackProvider
        template="react"
        files={files}
        theme="light"
        options={{
          visibleFiles: ['/App.jsx'],
          activeFile: '/App.jsx',
        }}
      >
        <SandpackPreview
          style={{ height: '100%' }}
          showOpenInCodeSandbox={false}
          showRefreshButton={false}
        />
      </SandpackProvider>
    </div>
  );
}

function buildFiles(comp: ComponentDefinition): Record<string, { code: string }> {
  const busShim = generateBusShim(comp.id);
  const storageShim = generateStorageShim(comp.id);
  const dataShim = generateDataShim(comp.id);

  return {
    '/App.jsx': {
      code: `
import React from 'react';
import bus from './bus-shim';
import storage from './storage-shim';
import data from './data-shim';

${comp.code}

export default function Wrapped() {
  if (typeof App === 'undefined') {
    return React.createElement('div', null, 'Error: Component must export a default function named "App"');
  }
  return React.createElement(App, { bus, storage, data });
}
`.trim(),
    },
    '/bus-shim.js': { code: busShim },
    '/storage-shim.js': { code: storageShim },
    '/data-shim.js': { code: dataShim },
  };
}
