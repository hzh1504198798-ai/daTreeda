import { parse } from '@babel/parser';
import type { ImportDeclaration } from '@babel/types';
import { ALLOWED_IMPORTS, BLOCKED_IMPORTS } from '@/lib/constants';

interface ValidationResult {
  valid: boolean;
  error?: string;
}

/**
 * Validate generated code for:
 * 1. Syntax correctness (via Babel parser)
 * 2. Import whitelist (no dangerous modules)
 * 3. Dangerous function calls (eval, new Function)
 */
export function validateCode(code: string): ValidationResult {
  // Step 1: Syntax check
  try {
    parse(code, {
      sourceType: 'module',
      plugins: ['jsx', 'typescript'],
      errorRecovery: false,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return { valid: false, error: `Syntax error: ${msg}` };
  }

  // Step 2: Import whitelist check
  const ast = parse(code, {
    sourceType: 'module',
    plugins: ['jsx', 'typescript'],
  });

  for (const node of ast.program.body) {
    if (node.type === 'ImportDeclaration') {
      const importNode = node as ImportDeclaration;
      const source = importNode.source.value;

      // Check blocked imports
      for (const blocked of BLOCKED_IMPORTS) {
        if (source === blocked || source.startsWith(blocked + '/')) {
          return {
            valid: false,
            error: `Blocked import: "${source}". This module is not allowed in sandbox.`,
          };
        }
      }

      // Check allowed imports (only react ecosystem by default)
      const isAllowed =
        ALLOWED_IMPORTS.has(source) ||
        source.startsWith('react') ||
        source.startsWith('@react');
      if (!isAllowed) {
        return {
          valid: false,
          error: `Disallowed import: "${source}". Only React ecosystem imports are permitted.`,
        };
      }
    }
  }

  // Step 3: Check for dangerous function calls in source
  if (/\beval\s*\(/.test(code)) {
    return { valid: false, error: 'eval() is not allowed in sandbox.' };
  }
  if (/\bnew\s+Function\s*\(/.test(code)) {
    return { valid: false, error: 'new Function() is not allowed in sandbox.' };
  }

  return { valid: true };
}
