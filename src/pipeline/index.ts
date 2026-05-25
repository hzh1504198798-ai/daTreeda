import type { PipelineInput, PipelineOutput, ComponentDefinition } from '@/core/types';
import { ModelRouter } from '@/ai/model-router';
import { ContextOrchestrator } from '@/ai/context-orchestrator';
import { buildSystemPrompt, buildUserPrompt } from './prompt-template';
import { extractCode } from './code-extractor';
import { validateCode } from './code-validator';
import { adaptForSandbox } from './sandbox-adapter';
import { generateId } from '@/lib/uuid';

const modelRouter = new ModelRouter();
const contextOrchestrator = new ContextOrchestrator();

/**
 * Full pipeline: user prompt → LLM → extract → validate → adapt → Sandpack files.
 */
export async function runPipeline(input: PipelineInput): Promise<PipelineOutput> {
  // 1. Build prompts
  const systemPrompt = buildSystemPrompt(input.existingEvents);
  const userPrompt = buildUserPrompt({
    componentName: input.componentName,
    userDescription: input.userPrompt,
    existingEvents: input.existingEvents,
  });

  // 2. Call LLM
  let rawCode: string;
  try {
    rawCode = await modelRouter.generate(systemPrompt, userPrompt, input.modelConfig);
  } catch (e) {
    return {
      success: false,
      error: `LLM API error: ${e instanceof Error ? e.message : String(e)}`,
      errorStage: 'extraction',
    };
  }

  // 3. Extract code
  const extracted = extractCode(rawCode);
  if (!extracted) {
    return {
      success: false,
      error: 'Failed to extract code from LLM response.',
      errorStage: 'extraction',
    };
  }

  // 4. Validate
  const validation = validateCode(extracted);
  if (!validation.valid) {
    // Try one auto-fix via LLM
    try {
      const fixPrompt = `The following React code has an error:\n\n${validation.error}\n\nCode:\n\`\`\`jsx\n${extracted}\n\`\`\`\n\nPlease fix the error and return ONLY the corrected code in a jsx code block.`;
      const fixedRaw = await modelRouter.generate(
        'You are a React expert. Fix code errors.',
        fixPrompt,
        input.modelConfig
      );
      const fixed = extractCode(fixedRaw);
      const reValidation = validateCode(fixed);
      if (reValidation.valid) {
        // Make a temporary component definition for sandbox adapt
        const tempComp: ComponentDefinition = {
          id: generateId(),
          name: input.componentName,
          description: input.userPrompt,
          code: fixed,
          declaredEvents: [],
          subscribedEvents: [],
          position: { x: 0, y: 0, w: 4, h: 3 },
          enabled: true,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        const files = adaptForSandbox(tempComp);
        return { success: true, code: fixed, files };
      }
    } catch {
      // Auto-fix failed, return original error
    }

    return {
      success: false,
      code: extracted,
      error: `Code validation failed: ${validation.error}`,
      errorStage: 'validation',
    };
  }

  // 5. Adapt for Sandbox
  try {
    const tempComp: ComponentDefinition = {
      id: generateId(),
      name: input.componentName,
      description: input.userPrompt,
      code: extracted,
      declaredEvents: [],
      subscribedEvents: [],
      position: { x: 0, y: 0, w: 4, h: 3 },
      enabled: true,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const files = adaptForSandbox(tempComp);
    return { success: true, code: extracted, files };
  } catch (e) {
    return {
      success: false,
      code: extracted,
      error: `Sandbox adaptation failed: ${e instanceof Error ? e.message : String(e)}`,
      errorStage: 'adaptation',
    };
  }
}
