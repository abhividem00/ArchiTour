
import { GoogleGenAI, Type, Modality } from "@google/genai";

// @google/genai compliance: Using process.env.API_KEY directly in the constructor
export const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

/**
 * Stage 1: Identify Landmark
 */
export async function identifyLandmark(base64Image: string) {
  const model = 'gemini-3-pro-preview';
  const response = await ai.models.generateContent({
    model,
    contents: {
      parts: [
        {
          inlineData: {
            mimeType: 'image/jpeg',
            data: base64Image,
          },
        },
        { text: "Identify this landmark. Return a JSON object with 'name' and 'location'. Be precise." }
      ]
    },
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          location: { type: Type.STRING },
        },
        required: ["name", "location"],
      },
    }
  });

  // response.text is a property, not a method
  return JSON.parse(response.text || '{}');
}

/**
 * Stage 2: Fetch History via Search Grounding
 */
export async function fetchLandmarkHistory(landmarkName: string) {
  const model = 'gemini-3-flash-preview';
  const response = await ai.models.generateContent({
    model,
    contents: `Provide a fascinating historical overview, architectural facts, and cultural significance of ${landmarkName}. Keep it engaging for a tourist.`,
    config: {
      tools: [{ googleSearch: {} }],
    },
  });

  return {
    text: response.text,
    sources: response.candidates?.[0]?.groundingMetadata?.groundingChunks || []
  };
}

/**
 * Stage 3: Generate TTS Narration
 */
export async function generateNarration(text: string) {
  const model = 'gemini-2.5-flash-preview-tts';
  const prompt = `Narrate the following landmark history with the voice of a sophisticated tour guide: ${text}`;
  
  const response = await ai.models.generateContent({
    model,
    contents: [{ parts: [{ text: prompt }] }],
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: { voiceName: 'Kore' }, // Sophisticated guide vibe
        },
      },
    },
  });

  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
}

// Audio Decoding Utilities (as per guidelines)
export function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

export async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}
