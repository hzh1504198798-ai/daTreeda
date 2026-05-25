import { describe, it, expect } from 'vitest';
import { extractCode } from '@/pipeline/code-extractor';

describe('extractCode', () => {
  it('extracts code from a jsx code fence', () => {
    const input = 'Here is your component:\n\n```jsx\nexport default function App() {\n  return <div>Hi</div>;\n}\n```';
    const result = extractCode(input);
    expect(result).toContain('export default function App()');
    expect(result).not.toContain('```');
  });

  it('extracts code from a tsx code fence', () => {
    const input = '```tsx\nconst App = () => <div>TSX</div>;\nexport default App;\n```';
    const result = extractCode(input);
    expect(result).toContain('const App = () =>');
  });

  it('extracts code from jsx without language tag', () => {
    const input = '```\nfunction App() { return <p>No tag</p>; }\n```';
    const result = extractCode(input);
    expect(result).toContain('function App()');
  });

  it('returns raw text if no code fence is found', () => {
    const input = 'export default function App() { return <div>Raw</div>; }';
    const result = extractCode(input);
    expect(result).toBe(input);
  });

  it('handles multiple code fences and picks the largest', () => {
    const input = '```json\n{"key": "val"}\n```\n\n```jsx\nexport default function Big() { return <div>Big one</div>; }\n```';
    const result = extractCode(input);
    expect(result).toContain('Big one');
  });

  it('strips leading/trailing whitespace and blank lines around code', () => {
    const input = '```jsx\n\n\nexport default function Clean() {}\n\n\n```';
    const result = extractCode(input);
    expect(result).toBe('export default function Clean() {}');
  });
});
