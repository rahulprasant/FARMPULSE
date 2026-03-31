# OpenAI Setup Guide for Web-Canvas

This guide helps you integrate OpenAI API into the Web-Canvas app.

## Step 1: Get Your OpenAI API Key

1. Go to [OpenAI Platform](https://platform.openai.com)
2. Sign up or log in
3. Navigate to **API keys** → **Create new secret key**
4. Copy the key (you'll only see it once)

## Step 2: Set Environment Variables

Create a `.env` file in the root directory (or update `.env.local`):

```env
OPENAI_API_KEY=sk-your-api-key-here
```

For development, use `.env.local`:
```env
# .env.local
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxx
NODE_ENV=development
```

## Step 3: Install Dependencies

```bash
npm install
```

This installs the OpenAI SDK (`openai@^4.52.0`) already added to `package.json`.

## Step 4: Run the Application

### Development:
```bash
npm run dev
```

### Production:
```bash
npm run build && npm start
```

## Available AI Endpoints

### 1. **Chat Completions**
```
POST /api/ai/chat
```
General-purpose chat for conversations and Q&A.

**Request:**
```json
{
  "messages": [
    { "role": "user", "content": "How can I improve crop yield?" }
  ]
}
```

**Response:**
```json
{
  "response": "Here are some ways to improve crop yield..."
}
```

### 2. **Farm Insights**
```
POST /api/ai/farm-insights
```
Generates actionable insights from farm activity data.

**Request:**
```json
{
  "activityData": {
    "crops": ["wheat", "rice"],
    "activities": ["planting", "irrigation"],
    "yield": "2000 kg/hectare"
  }
}
```

**Response:**
```json
{
  "insights": "Based on your data, here are 3-5 recommendations..."
}
```

### 3. **Crop Health Analysis**
```
POST /api/ai/analyze-crop
```
Analyzes crop health from images using GPT-4 Vision.

**Request:**
```json
{
  "imageUrl": "https://example.com/crop.jpg",
  "description": "Yellow spots on leaves, plant looks stressed"
}
```

**Response:**
```json
{
  "analysis": "Health Status: Moderate\nIssues: Leaf spot disease\nRecommendation: Apply fungicide..."
}
```

### 4. **Product Recommendations**
```
POST /api/ai/recommendations
```
Recommends products based on user preferences and purchase history.

**Request:**
```json
{
  "userPreferences": {
    "cropType": "wheat",
    "farmsSize": "10 hectares"
  },
  "purchaseHistory": [
    { "product": "Fertilizer A", "quantity": 5 },
    { "product": "Pesticide B", "quantity": 2 }
  ]
}
```

**Response:**
```json
{
  "recommendations": "Based on your history, we recommend..."
}
```

## Client-Side Usage

Use the provided React hooks in `client/src/hooks/useAI.ts`:

```tsx
import { useAIChat, useAIFarmInsights, useAICropAnalysis } from "@/hooks/useAI";

export function MyComponent() {
  const { chat, loading } = useAIChat();
  const { generateInsights, loading: insightsLoading } = useAIFarmInsights();

  const handleChat = async () => {
    const response = await chat([
      { role: "user", content: "What's the best fertilizer for wheat?" }
    ]);
    console.log(response);
  };

  return (
    <button onClick={handleChat} disabled={loading}>
      {loading ? "Loading..." : "Ask AI"}
    </button>
  );
}
```

## Cost & Rate Limits

- **GPT-4o-mini**: ~$0.15 per 1M input tokens (recommended for most queries)
- **GPT-4o**: ~$5 per 1M input tokens (for vision/complex tasks)
- **Embedding Model**: ~$0.02 per 1M tokens

**Rate Limits** (free tier): 3 requests/min, 40k requests/day

See [OpenAI Pricing](https://openai.com/pricing) for latest rates.

## Security Best Practices

✅ **Do:**
- Store API key in `.env` (never commit to git)
- Call AI endpoints from server-side routes only
- Validate user input before sending to OpenAI
- Implement request rate limiting
- Log API errors securely

❌ **Don't:**
- Expose API key in frontend code
- Send sensitive PII to OpenAI (anonymize if needed)
- Make unlimited API calls without monitoring

## Troubleshooting

### "OPENAI_API_KEY is not set"
- Check `.env` file exists and has correct key
- Restart dev server after adding `.env`

### 429 Rate Limit Error
- Implement exponential backoff retry logic
- Upgrade OpenAI account for higher limits

### Timeout Errors
- Increase timeout in fetch calls
- Use shorter prompts to reduce latency
- Consider using lower-cost models

## Next Steps

1. Add AI features to your dashboard
2. Integrate with existing activity/analytics data
3. Fine-tune prompts for your specific use case
4. Monitor costs and optimize model selection
5. Consider caching frequently requested insights

## Resources

- [OpenAI API Docs](https://platform.openai.com/docs)
- [Model Comparison](https://platform.openai.com/docs/models)
- [Best Practices](https://platform.openai.com/docs/guides/production-best-practices)
