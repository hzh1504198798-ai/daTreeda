/**
 * Extract React component code from LLM raw output.
 * Handles: markdown code fences with jsx/tsx/no tag, raw code, multiple blocks.
 */
export function extractCode(raw: string): string {
  const lines = raw.split('\n');
  const blocks: string[] = [];
  let inBlock = false;
  let currentBlock: string[] = [];

  for (const line of lines) {
    if (line.startsWith('```')) {
      if (inBlock) {
        // Closing fence — push the accumulated block
        blocks.push(currentBlock.join('\n').trim());
        currentBlock = [];
        inBlock = false;
      } else {
        // Opening fence — start accumulating
        inBlock = true;
      }
    } else if (inBlock) {
      currentBlock.push(line);
    }
    // else: outside a block, ignore surrounding text
  }

  if (blocks.length === 0) {
    // No code fences found — return raw text as-is
    return raw.trim();
  }

  // In case of an unclosed block at EOF, capture it too
  if (inBlock && currentBlock.length > 0) {
    blocks.push(currentBlock.join('\n').trim());
  }

  // Pick the largest block (most likely the real code, not JSON snippets)
  blocks.sort((a, b) => b.length - a.length);
  return blocks[0];
}
