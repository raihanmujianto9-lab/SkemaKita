import { GoogleGenAI, type ContentListUnion, type GenerateContentConfig } from "@google/genai";

export const PRIMARY_GEMINI_MODEL = "gemini-3.5-flash-lite";
export const FALLBACK_GEMINI_MODEL = "gemini-helium";
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

export function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY belum dikonfigurasi di environment server (.env.local)."
    );
  }
  return new GoogleGenAI({ apiKey });
}

export async function generateWithFallback(params: {
  contents: ContentListUnion;
  config?: GenerateContentConfig;
}): Promise<string> {
  const ai = getGeminiClient();

  try {
    const response = await ai.models.generateContent({
      model: PRIMARY_GEMINI_MODEL,
      contents: params.contents,
      config: params.config,
    });
    return response.text ?? "";
  } catch (primaryError) {
    try {
      const fallbackResponse = await ai.models.generateContent({
        model: FALLBACK_GEMINI_MODEL,
        contents: params.contents,
        config: params.config,
      });
      return fallbackResponse.text ?? "";
    } catch {
      throw primaryError;
    }
  }
}

export async function fileToInlinePart(file: File): Promise<{
  inlineData: { data: string; mimeType: string };
}> {
  const arrayBuffer = await file.arrayBuffer();
  const base64 = Buffer.from(arrayBuffer).toString("base64");
  return {
    inlineData: {
      data: base64,
      mimeType: file.type || "application/octet-stream",
    },
  };
}
