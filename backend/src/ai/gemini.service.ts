import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env";
import { AppError } from "../utils/app-error";

const DEFAULT_MODEL = "gemini-3.6-flash";

function assertApiKey(): string {
  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AppError(
      503,
      "Gemini API is not configured. Set GEMINI_API_KEY in backend/.env"
    );
  }
  return apiKey;
}

function createClient() {
  return new GoogleGenAI({ apiKey: assertApiKey() });
}

function mapGeminiError(error: unknown): never {
  const message =
    error instanceof Error ? error.message : "Gemini request failed";

  if (/API key not valid|api key/i.test(message) && !/INVALID_ARGUMENT/i.test(message)) {
    throw new AppError(401, "Invalid Gemini API key");
  }

  if (/API_KEY_INVALID|API key not valid/i.test(message)) {
    throw new AppError(401, "Invalid Gemini API key");
  }

  if (/PERMISSION_DENIED|403/i.test(message)) {
    throw new AppError(403, "Gemini API permission denied");
  }

  if (/RESOURCE_EXHAUSTED|429|quota/i.test(message)) {
    throw new AppError(429, "Gemini API rate limit or quota exceeded");
  }

  throw new AppError(502, `Gemini API error: ${message}`);
}

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) {
      return JSON.parse(fenced[1].trim());
    }
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new AppError(502, "Gemini returned non-JSON content");
  }
}

export const geminiService = {
  async generateText(prompt: string, model = DEFAULT_MODEL): Promise<string> {
    const trimmed = prompt.trim();
    if (!trimmed) {
      throw new AppError(400, "prompt is required");
    }

    try {
      const ai = createClient();
      const response = await ai.models.generateContent({
        model,
        contents: trimmed,
      });

      const text = response.text?.trim();
      if (!text) {
        throw new AppError(502, "Gemini returned an empty response");
      }

      return text;
    } catch (error) {
      if (error instanceof AppError) throw error;
      mapGeminiError(error);
    }
  },

  async generateJson<T = unknown>(
    prompt: string,
    model = DEFAULT_MODEL
  ): Promise<T> {
    const trimmed = prompt.trim();
    if (!trimmed) {
      throw new AppError(400, "prompt is required");
    }

    try {
      const ai = createClient();
      const response = await ai.models.generateContent({
        model,
        contents: trimmed,
        config: {
          responseMimeType: "application/json",
          temperature: 0.4,
        },
      });

      const text = response.text?.trim();
      if (!text) {
        throw new AppError(502, "Gemini returned an empty response");
      }

      return extractJson(text) as T;
    } catch (error) {
      if (error instanceof AppError) throw error;
      mapGeminiError(error);
    }
  },

  async analyzeImageJson<T = unknown>(input: {
    prompt: string;
    mimeType: string;
    base64Data: string;
    model?: string;
  }): Promise<T> {
    const prompt = input.prompt.trim();
    if (!prompt) {
      throw new AppError(400, "prompt is required");
    }
    if (!input.base64Data) {
      throw new AppError(400, "image data is required");
    }

    try {
      const ai = createClient();
      const response = await ai.models.generateContent({
        model: input.model ?? DEFAULT_MODEL,
        contents: [
          {
            role: "user",
            parts: [
              { text: prompt },
              {
                inlineData: {
                  mimeType: input.mimeType,
                  data: input.base64Data,
                },
              },
            ],
          },
        ],
        config: {
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      });

      const text = response.text?.trim();
      if (!text) {
        throw new AppError(502, "Gemini Vision returned an empty response");
      }

      return extractJson(text) as T;
    } catch (error) {
      if (error instanceof AppError) throw error;
      mapGeminiError(error);
    }
  },
};
