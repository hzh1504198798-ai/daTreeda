// src/app/api/generate/route.ts
import { NextRequest, NextResponse } from 'next/server';
import type { PipelineInput } from '@/core/types';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const input: PipelineInput = {
      userPrompt: body.userPrompt,
      existingEvents: body.existingEvents || [],
      modelConfig: {
        provider: body.provider || 'openai',
        modelId: body.modelId || 'gpt-4o',
        apiKey: body.apiKey || process.env.OPENAI_API_KEY || '',
      },
      componentName: body.componentName || 'GeneratedComponent',
    };

    if (!input.modelConfig.apiKey) {
      return NextResponse.json(
        { success: false, error: 'No API key provided. Configure a model in Settings.' },
        { status: 400 }
      );
    }

    // Dynamic import pipeline (it uses @babel/parser which is Node-only)
    const { runPipeline } = await import('@/pipeline/index');
    const result = await runPipeline(input);

    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json(
      {
        success: false,
        error: `Internal error: ${e instanceof Error ? e.message : String(e)}`,
      },
      { status: 500 }
    );
  }
}
