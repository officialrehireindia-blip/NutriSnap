import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import bodyParser from "body-parser";
import { GoogleGenerativeAI } from "@google/generative-ai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(bodyParser.json({ limit: "10mb" }));

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

  // API Routes
  app.post("/api/analyze-food", async (req, res) => {
    try {
      const { base64Image } = req.body;
      
      if (!process.env.GEMINI_API_KEY) {
        console.error("GEMINI_API_KEY is missing");
        return res.status(500).json({ error: "Server configuration error: Gemini API key missing." });
      }

      if (!base64Image) {
        return res.status(400).json({ error: "Image data is required" });
      }

      const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

      const prompt = `
        You are an expert Nutritional AI specialized in accurately estimating calories and macros from food photos.
        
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

      // Remove header if present
      const imageParts = base64Image.split(",");
      const imageData = imageParts.length > 1 ? imageParts[1] : imageParts[0];

      const result = await model.generateContent([
        {
          inlineData: {
            data: imageData,
            mimeType: "image/jpeg"
          }
        },
        prompt
      ]);

      const response = await result.response;
      const text = response.text();
      const jsonMatch = text.match(/\{.*\}/s);
      
      if (!jsonMatch) {
        throw new Error("Failed to parse AI response");
      }
      
      res.json(JSON.parse(jsonMatch[0]));
    } catch (error: any) {
      console.error("AI Analysis Error:", error);
      res.status(500).json({ error: "Visual identification failed. Please try again or enter manually." });
    }
  });

  app.post("/api/get-coach-advice", async (req, res) => {
    try {
      const { mealHistory, profile, todayTotals } = req.body;

      if (!process.env.GEMINI_API_KEY) {
        return res.status(500).json({ error: "Gemini API key missing" });
      }

      const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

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

        Historical Context:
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

      const result = await model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();
      const jsonMatch = text.match(/\{.*\}/s);
      
      if (!jsonMatch) {
        throw new Error("Failed to parse AI Coach response");
      }
      
      res.json(JSON.parse(jsonMatch[0]));
    } catch (error) {
      console.error("AI Coach Error:", error);
      res.json({
        insight: "Keep tracking your progress!",
        motivation: "You are doing great, stay focused on your goals!",
        recommendation: "Try to include some protein in your next meal.",
        warning: null
      });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
    console.log(`Gemini API Key present: ${!!process.env.GEMINI_API_KEY}`);
  });
}

startServer();
