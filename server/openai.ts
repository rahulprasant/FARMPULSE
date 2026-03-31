import OpenAI from "openai";

const openai = process.env.OPENAI_API_KEY 
  ? new OpenAI({
      apiKey: process.env.OPENAI_API_KEY,
    })
  : null;

export interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

/**
 * Chat completion for general conversations and insights
 */
export async function getChatCompletion(
  messages: ChatMessage[],
  model: string = "gpt-4o-mini"
): Promise<string> {
  if (!openai || !process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY environment variable is not set");
  }

  const response = await openai.chat.completions.create({
    model,
    messages,
    temperature: 0.7,
    max_tokens: 1000,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No response content from OpenAI");
  }

  return content;
}

/**
 * Generate farm insights based on activity data
 */
export async function generateFarmInsights(activityData: any): Promise<string> {
  const systemPrompt = `You are an expert agricultural consultant helping farmers optimize their operations. 
Provide actionable insights based on the farm activity data provided. Be concise and practical.
Focus on: productivity improvements, cost savings, resource optimization, and sustainability.`;

  const userPrompt = `Here's my farm activity data for the past week:
${JSON.stringify(activityData, null, 2)}

Please provide 3-5 key insights and recommendations.`;

  return getChatCompletion(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    "gpt-4o-mini"
  );
}

/**
 * Analyze crop health from image URL and user description
 */
export async function analyzeCropHealth(
  imageUrl: string,
  description: string
): Promise<string> {
  if (!openai || !process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY environment variable is not set");
  }

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "user",
        content: [
          {
            type: "text",
            text: `You are an expert agronomist. Analyze this crop image and description to assess crop health.
User description: "${description}"

Provide:
1. Health status (Healthy/Moderate/Poor)
2. Detected issues or anomalies
3. Recommended treatments or actions
4. Confidence level (High/Medium/Low)`,
          },
          {
            type: "image_url",
            image_url: {
              url: imageUrl,
            },
          },
        ],
      },
    ],
    max_tokens: 500,
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("No response content from OpenAI vision");
  }

  return content;
}

/**
 * Generate embeddings for semantic search
 */
export async function getEmbedding(text: string): Promise<number[]> {
  if (!openai || !process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY environment variable is not set");
  }

  const response = await openai.embeddings.create({
    model: "text-embedding-3-small",
    input: text,
  });

  return response.data[0].embedding;
}

/**
 * Generate product recommendations based on user history and preferences
 */
export async function generateProductRecommendations(
  userPreferences: any,
  purchaseHistory: any[]
): Promise<string> {
  const systemPrompt = `You are a farm supply recommendation expert. 
Based on user preferences and purchase history, recommend relevant products and services.
Keep recommendations practical and cost-effective.`;

  const userPrompt = `
User Preferences:
${JSON.stringify(userPreferences, null, 2)}

Recent Purchases:
${purchaseHistory.map((p) => `- ${p.product}: ${p.quantity} units`).join("\n")}

Please recommend 3-5 products or services that could benefit this farmer.`;

  return getChatCompletion(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt },
    ],
    "gpt-4o-mini"
  );
}

export default {
  getChatCompletion,
  generateFarmInsights,
  analyzeCropHealth,
  getEmbedding,
  generateProductRecommendations,
};
