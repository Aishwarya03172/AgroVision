import { GoogleGenAI } from "@google/genai";
import { env } from "./env";

export function createGeminiClient() {
  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({ apiKey });
}

export const geminiClient = createGeminiClient();
