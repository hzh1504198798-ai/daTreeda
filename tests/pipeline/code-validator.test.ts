// tests/pipeline/code-validator.test.ts
import { describe, it, expect } from 'vitest';
import { validateCode } from '@/pipeline/code-validator';

describe('validateCode', () => {
  it('passes valid JSX code', () => {
    const code = `
import React from 'react';
export default function App() {
  return <div>Hello</div>;
}`;
    const result = validateCode(code);
    expect(result.valid).toBe(true);
  });

  it('passes code with useState and useEffect', () => {
    const code = `
import React, { useState, useEffect } from 'react';
export default function Counter() {
  const [count, setCount] = useState(0);
  useEffect(() => { document.title = String(count); }, [count]);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}`;
    const result = validateCode(code);
    expect(result.valid).toBe(true);
  });

  it('rejects code with syntax errors', () => {
    const code = 'export default function Broken({) { return <div>; }';
    const result = validateCode(code);
    expect(result.valid).toBe(false);
    expect(result.error).toBeDefined();
  });

  it('rejects code importing fs module', () => {
    const code = `
import fs from 'fs';
export default function App() { return <div>bad</div>; }`;
    const result = validateCode(code);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('fs');
  });

  it('rejects code importing child_process', () => {
    const code = `
import { exec } from 'child_process';
export default function App() { return null; }`;
    const result = validateCode(code);
    expect(result.valid).toBe(false);
  });

  it('allows importing from react and react-dom', () => {
    const code = `
import React, { useMemo } from 'react';
import { render } from 'react-dom';
export default function App() { return <div/>; }`;
    const result = validateCode(code);
    expect(result.valid).toBe(true);
  });

  it('rejects code with eval()', () => {
    const code = 'export default function App() { eval("alert(1)"); return null; }';
    const result = validateCode(code);
    expect(result.valid).toBe(false);
    expect(result.error).toContain('eval');
  });
});
