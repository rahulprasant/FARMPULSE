import { useCallback, useState } from "react";
import { useToast } from "@/hooks/use-toast";

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

export function useAIChat() {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const chat = useCallback(
    async (messages: ChatMessage[]): Promise<string | null> => {
      setLoading(true);
      try {
        const response = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages }),
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error("Failed to get chat response");
        }

        const data = await response.json();
        return data.response;
      } catch (error) {
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Chat failed",
          variant: "destructive",
        });
        return null;
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  return { chat, loading };
}

export function useAIFarmInsights() {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const generateInsights = useCallback(
    async (activityData: any): Promise<any | null> => {
      setLoading(true);
      try {
        const response = await fetch("/api/ai/farm-insights", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ activityData }),
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error("Failed to generate insights");
        }

        const data = await response.json();
        return data.data || data;
      } catch (error) {
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Insights generation failed",
          variant: "destructive",
        });
        return null;
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  return { generateInsights, loading };
}

export function useAICropAnalysis() {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const analyzeCrop = useCallback(
    async (imageUrl: string, description: string): Promise<string | null> => {
      setLoading(true);
      try {
        const response = await fetch("/api/ai/analyze-crop", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ imageUrl, description }),
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error("Failed to analyze crop");
        }

        const data = await response.json();
        return data.analysis;
      } catch (error) {
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Crop analysis failed",
          variant: "destructive",
        });
        return null;
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  return { analyzeCrop, loading };
}

export function useAIRecommendations() {
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const getRecommendations = useCallback(
    async (userPreferences: any, purchaseHistory: any[]): Promise<any | null> => {
      setLoading(true);
      try {
        const response = await fetch("/api/ai/recommendations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ userPreferences, purchaseHistory }),
          credentials: "include",
        });

        if (!response.ok) {
          throw new Error("Failed to get recommendations");
        }

        const data = await response.json();
        return data.data || data;
      } catch (error) {
        toast({
          title: "Error",
          description: error instanceof Error ? error.message : "Recommendations failed",
          variant: "destructive",
        });
        return null;
      } finally {
        setLoading(false);
      }
    },
    [toast]
  );

  return { getRecommendations, loading };
}
