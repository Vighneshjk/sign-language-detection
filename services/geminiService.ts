
import { GoogleGenAI, Type, Modality } from "@google/genai";
import { SYSTEM_INSTRUCTION } from "../constants";

const getAIClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
};

export const translateGesture = async (base64Image: string): Promise<{ text: string | null; confidence: number }> => {
  const ai = getAIClient();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: [
        {
          parts: [
            { text: "Identify the ISL gesture in this image. " + SYSTEM_INSTRUCTION },
            { inlineData: { mimeType: 'image/jpeg', data: base64Image } }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING, description: "The translated ISL word or letter" },
            confidence: { type: Type.NUMBER, description: "Confidence score 0-1" }
          },
          required: ["text", "confidence"]
        }
      }
    });

    const result = JSON.parse(response.text || '{}');
    return {
      text: result.text || null,
      confidence: result.confidence || 0
    };
  } catch (error) {
    console.error("Gemini Vision Translation Error:", error);
    return { text: null, confidence: 0 };
  }
};

export const generateSpeech = async (text: string): Promise<string | null> => {
  const ai = getAIClient();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: `Say clearly: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Kore' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio || null;
  } catch (error) {
    console.error("Gemini TTS Error:", error);
    return null;
  }
};
