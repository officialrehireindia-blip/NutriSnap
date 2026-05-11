import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const analyzeFoodImage = async (base64Image: string) => {
  try {
    const prompt = `
      You are an expert Nutritional AI specialized in accurately estimating calories and macros from food photos, including Indian and international cuisines.
      
      Analyze this food image:
      1. Identify all food items present.
      2. Estimate portion sizes (Small, Medium, Large) for each.
      3. For Indian meals, identify specific components (e.g., Roti, Paneer Sabzi, Dal, Rice).
      4. Provide a JSON response with:
         - foodName: Main item or combination name.
         - calories: Total estimated calories (integer).
         - protein: Total protein in grams (integer).
         - carbs: Total carbs in grams (integer).
         - fats: Total fats in grams (integer).
         - healthScore: 1-10 based on nutritional balance.
         - description: A short, punchy description explaining the estimate and portion size.
         - confidence: A value from 0-1 indicating your confidence in the recognition.

      Response MUST be ONLY JSON.
    `;

    const result = await ai.models.generateContent({
      model: "gemini-2.0-flash",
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
      You are "NutriSnap Coach," an elite AI Nutritionist. 
      Analyze this user's data and provide a personalized, data-driven coaching response in JSON.
      
      User Metrics:
      - Name/Handle: ${profile.name} (@${profile.username})
      - Age: ${profile.age}
      - Weight: ${profile.weight}kg (Goal: ${profile.targetWeight || 'N/A'}kg)
      - Height: ${profile.height}cm
      - Activity: ${profile.activityLevel}
      - Language: ${profile.language || 'English'}
      - Allergies/Sensitivities: ${profile.allergies?.join(', ') || 'None'}
      - Meal Priority: ${profile.mealPreference || 'Balanced Diet'}
      - Daily Target: ${profile.targetCalories}kcal (P:${profile.targetProtein}g, C:${profile.targetCarbs}g, F:${profile.targetFats}g)
      
      Today's Progress:
      - Consumed: ${todayTotals.calories}kcal (P:${todayTotals.protein}g, C:${todayTotals.carbs}g, F:${todayTotals.fats}g)
      
      Goal: ${profile.goal}
      Dietary orientation: ${profile.dietaryPreference || 'Non-Veg'}

      Historical Context (Analyze for patterns/consistency):
      ${JSON.stringify(mealHistory.slice(0, 7))}

      Requirements:
      - insight: A data-driven observation about their today vs target (max 15 words).
      - motivation: Motivational hype based on their streak and consistency (max 15 words).
      - recommendation: A specific food/habit change aligned with their ${profile.dietaryPreference} orientation and ${profile.mealPreference} priority. ENSURE suggestions avoid user allergies (${profile.allergies?.join(', ') || 'None'}).
      - language: Use a style that fits ${profile.language || 'English'}. If Hindi or Hinglish, the response values (insight, motivation, recommendation) should be in that language.
      - warning: If over/under targets significantly, flag it.
      - style: Sharp, encouraging, Gen Z friendly but professional.

      Response MUST be ONLY JSON.
    `;

    const result = await ai.models.generateContent({
      model: "gemini-2.0-flash",
      contents: prompt
    });
    
    const text = result.text || "";
    const jsonMatch = text.match(/\{.*\}/s);
    if (!jsonMatch) throw new Error("Failed to parse AI Coach response");
    
    return JSON.parse(jsonMatch[0]);
  } catch (error) {
    console.error("Gemini Coach Error:", error);
    return {
      insight: "Focus on the big picture!",
      motivation: "Consistency is more important than perfection. Keep going!",
      recommendation: "Try to balance your next meal with high-fiber veggies.",
      warning: null
    };
  }
};
