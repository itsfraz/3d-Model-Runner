import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const getGameCommentary = async (score: number): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `I just finished a run in a 3D infinite runner game. My score was ${Math.floor(score)}. 
      Give me a very short, witty, 1-sentence comment. 
      If the score is low (< 500), roast me gently. 
      If high (> 1000), praise me like a god.`,
    });
    return response.text || "Keep running!";
  } catch (error) {
    console.error("Gemini API Error:", error);
    return "Connection lost, but your spirit runs on!";
  }
};
