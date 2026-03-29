import OpenAI from "openai";
import type { OpenRouterSettings } from "../types";

export interface OpenRouterStreamCallbacks {
  onToken: (token: string) => void;
  onComplete: (fullResponse: string) => void;
  onError: (error: string) => void;
}

export async function streamOpenRouter(
  settings: OpenRouterSettings,
  systemPrompt: string,
  userPrompt: string,
  callbacks: OpenRouterStreamCallbacks
): Promise<void> {
  const client = new OpenAI({
    baseURL: "https://openrouter.ai/api/v1",
    apiKey: settings.api_key,
    dangerouslyAllowBrowser: true,
  });

  try {
    const stream = await client.chat.completions.create({
      model: settings.model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userPrompt },
      ],
      stream: true,
    });

    let fullResponse = "";
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || "";
      if (!content) continue;
      fullResponse += content;
      callbacks.onToken(content);
    }
    callbacks.onComplete(fullResponse);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    callbacks.onError(message);
  }
}

