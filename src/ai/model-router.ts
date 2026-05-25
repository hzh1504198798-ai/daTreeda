import { createOpenAI } from '@ai-sdk/openai';
import { createAnthropic } from '@ai-sdk/anthropic';
import { generateText, type LanguageModel } from 'ai';
import type { ModelConfig, ModelProvider } from '@/core/types';

export class ModelRouter {
  /**
   * Generate text using the configured model provider.
   * Returns the raw text response from the LLM.
   */
  async generate(
    systemPrompt: string,
    userPrompt: string,
    config: ModelConfig
  ): Promise<string> {
    const model = this.resolveModel(config);
    const result = await generateText({
      model,
      system: systemPrompt,
      prompt: userPrompt,
      maxTokens: 4096,
      temperature: 0.3,
    });
    return result.text;
  }

  private resolveModel(config: ModelConfig): LanguageModel {
    switch (config.provider) {
      case 'openai': {
        const openai = createOpenAI({ apiKey: config.apiKey });
        return openai(config.modelId || 'gpt-4o');
      }
      case 'anthropic': {
        const anthropic = createAnthropic({ apiKey: config.apiKey });
        return anthropic(config.modelId || 'claude-sonnet-4-6');
      }
      default:
        throw new Error(`Unsupported model provider: ${config.provider}`);
    }
  }
}
