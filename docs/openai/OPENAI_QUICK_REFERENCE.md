#!/bin/bash
# OpenAI Integration Quick Reference

## 1️⃣ SETUP (One-time)
npm install
# Then create .env with: OPENAI_API_KEY=sk-proj-YOUR-KEY

## 2️⃣ RUN
npm run dev

## 3️⃣ USE IN REACT COMPONENT

### Option A: Pre-built Component (Easiest)
```tsx
import { AIAssistant } from "@/components/ui/AIAssistant";

export default function Dashboard() {
  return <AIAssistant />;
}
```

### Option B: Custom with Hooks
```tsx
import { useAIChat } from "@/hooks/useAI";

export default function ChatBot() {
  const { chat, loading } = useAIChat();
  
  const handleAsk = async () => {
    const response = await chat([
      { role: "user", content: "How to increase crop yield?" }
    ]);
    console.log(response);
  };
  
  return <button onClick={handleAsk}>{loading ? "..." : "Ask"}</button>;
}
```

## 4️⃣ API ENDPOINTS

| Endpoint | Method | Auth | Role | Purpose |
|----------|--------|------|------|---------|
| `/api/ai/chat` | POST | ✅ | Any | Chat |
| `/api/ai/farm-insights` | POST | ✅ | Farmer | Analyze farm data |
| `/api/ai/analyze-crop` | POST | ✅ | Farmer | Crop health check |
| `/api/ai/recommendations` | POST | ✅ | Any | Product suggestions |

## 5️⃣ COST PER 1000 USERS
- 1000 chats/month: ~$0.30
- 1000 insights/month: ~$0.80
- 1000 crop analyses/month: ~$5.00

## 6️⃣ TROUBLESHOOTING
- "API key not set" → Check .env file
- "401 Unauthorized" → Verify key in OpenAI dashboard
- "429 Too Many Requests" → Wait or upgrade plan
- "Timeout" → Use shorter prompts or smaller models

## 7️⃣ FILES
- Backend: `server/openai.ts` (service)
- Frontend: `client/src/hooks/useAI.ts` (hooks)
- Component: `client/src/components/ui/AIAssistant.tsx` (UI)
- Docs: `OPENAI_SETUP.md`, `OPENAI_INTEGRATION.md`

---
Done! 🎉
