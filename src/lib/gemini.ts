
export const analyzeFoodImage = async (base64Image: string) => {
  try {
    const response = await fetch("/api/analyze-food", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ base64Image }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "AI scan failed");
    }

    return await response.json();
  } catch (error: any) {
    console.error("Gemini Scan Error:", error);
    throw error;
  }
};

export const getCoachAdvice = async (mealHistory: any[], profile: any, todayTotals: any) => {
  try {
    const response = await fetch("/api/get-coach-advice", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ mealHistory, profile, todayTotals }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Coach advice failed");
    }

    return await response.json();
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
