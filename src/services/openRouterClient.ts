import OpenAI from 'openai';
import type { OpenRouterSettings } from '../types';

export interface OpenRouterStreamCallbacks {
  onToken: (token: string) => void;
  onComplete: (fullResponse: string) => void;
  onError: (error: string) => void;
}

export async function sendToOpenRouter(
  settings: OpenRouterSettings,
  systemPrompt: string,
  userPrompt: string,
  callbacks: OpenRouterStreamCallbacks
): Promise<void> {
  const client = new OpenAI({
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: settings.api_key,
    dangerouslyAllowBrowser: true, // Required for browser/Tauri environment
  });

  try {
    const stream = await client.chat.completions.create({
      model: settings.model,
      messages: [
        {
          role: 'system',
          content: systemPrompt,
        },
        {
          role: 'user',
          content: userPrompt,
        },
      ],
      stream: true,
    });

    let fullResponse = '';

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || '';
      if (content) {
        fullResponse += content;
        callbacks.onToken(content);
      }
    }

    callbacks.onComplete(fullResponse);
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    callbacks.onError(errorMessage);
  }
}
