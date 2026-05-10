import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const analyzeFoodImage = async (base64Image: string) => {
  try {
    const prompt = `
      Analyze this food image and provide a JSON response with the following information:
      - foodName: The name of the food.
      - calories: Estimated total calories (number).
      - protein: Estimated protein in grams (number).
      - carbs: Estimated carbohydrates in grams (number).
      - fats: Estimated fats in grams (number).
      - healthScore: A score from 1-10 (number).
      - description: A brief one-sentence nutritional summary.

      Include Indian foods specifically if detected (e.g. Roti, Poha, Dal).
      Response must be ONLY JSON.
    `;

    const result = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [
        {
          inlineData: {
            data: base64Image.split(',')[1] || base64Image,
            mimeType: "image/jpeg"
          }
        },
        { text: prompt }
      ]
    });

    const text = result.text || "";
    const jsonMatch = text.match(/\{.*\}/s);
    if (!jsonMatch) throw new Error("Failed to parse AI response");
    
    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    console.error("Gemini Scan Error:", error);
    throw error;
  }
};

export const getCoachAdvice = async (mealHistory: any[], profile: any, todayTotals: any) => {
  try {
    const prompt = `
      You are "SnapCoach," a premium, Gen Z-friendly AI Nutrition Coach. 
      Analyze this user's data and provide a structured coaching response in JSON format.
      
      User Profile: ${JSON.stringify(profile)}
      Today's Macros: ${JSON.stringify(todayTotals)}
      Last 7 Days History (brief): ${JSON.stringify(mealHistory.slice(-10).map(m => ({ name: m.foodName, cal: m.calories, p: m.protein, c: m.carbs, f: m.fats })))}

      Current Goal: ${profile.goal}
      
      Requirements:
      - insight: A punchy observation about their current status (max 15 words).
      - motivation: A hype-up message or supportive comment (max 15 words).
      - recommendation: One specific, actionable tip (e.g., "Add 30g protein to dinner").
      - warning: A gentle nudge if they are far off track, else null.
      - style: Motivational, smart, uses minor modern slang (e.g. "bet", "no cap", "vibes").

      Response MUST be ONLY high-quality JSON.
    `;

    const result = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt
    });
    
    const text = result.text || "";
    const jsonMatch = text.match(/\{.*\}/s);
    if (!jsonMatch) throw new Error("Failed to parse AI Coach response");
    
    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    console.error("Gemini Coach Error:", error);
    return {
      insight: "You're on your way to greatness!",
      motivation: "Every meal logged is a step toward your goal. Keep that energy!",
      recommendation: "Focus on hitting your protein target for better recovery.",
      warning: null
    };
  }
};
