import { useState, useRef, useEffect } from "react";
import { useAIChat, useAIFarmInsights, useAICropAnalysis } from "@/hooks/useAI";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";

interface Message {
  role: "user" | "assistant";
  content: string;
  timestamp: Date;
}

export function AIAssistant() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [activeTab, setActiveTab] = useState<"chat" | "insights" | "crop">("chat");
  const { chat, loading: chatLoading } = useAIChat();
  const { generateInsights, loading: insightsLoading } = useAIFarmInsights();
  const { analyzeCrop, loading: cropLoading } = useAICropAnalysis();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || chatLoading) return;

    const userMessage: Message = {
      role: "user",
      content: input,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");

    const response = await chat([
      ...messages.map((m) => ({ role: m.role, content: m.content })),
      { role: "user", content: input },
    ]);

    if (response) {
      const assistantMessage: Message = {
        role: "assistant",
        content: response,
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, assistantMessage]);
    }
  };

  const handleGenerateInsights = async () => {
    if (insightsLoading) return;

    // Example activity data - replace with real data
    const activityData = {
      crops: ["wheat", "rice"],
      totalArea: 10,
      activities: ["planting", "irrigation", "fertilizer_application"],
      recentYield: 2000,
      weather: "moderate_rainfall",
    };

    const insights = await generateInsights(activityData);
    if (insights) {
      // Format insights data into readable text
      let content = '';
      if (typeof insights === 'string') {
        content = insights;
      } else if (insights.tips && Array.isArray(insights.tips)) {
        content = '🌾 Farm Insights:\n\n' + insights.tips.map(
          (tip: any) => `📌 ${tip.title} (${tip.category})\n${tip.description}\nImpact: ${tip.impact}`
        ).join('\n\n');
      } else {
        content = JSON.stringify(insights, null, 2);
      }
      const message: Message = {
        role: "assistant",
        content,
        timestamp: new Date(),
      };
      setMessages([message]);
    }
  };

  const handleAnalyzeCrop = async () => {
    if (cropLoading) return;

    // Example data - replace with actual image URL and description
    const imageUrl =
      "https://upload.wikimedia.org/wikipedia/commons/a/a7/Camponotus_flavomarginatus_ant.jpg";
    const description = "Leaves showing yellow spots and wilting signs";

    const analysis = await analyzeCrop(imageUrl, description);
    if (analysis) {
      const message: Message = {
        role: "assistant",
        content: analysis,
        timestamp: new Date(),
      };
      setMessages([message]);
    }
  };

  return (
    <div className="w-full max-w-2xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            🤖 AI Farm Assistant
          </CardTitle>
          <div className="flex gap-2 mt-4">
            <Button
              variant={activeTab === "chat" ? "default" : "outline"}
              onClick={() => {
                setActiveTab("chat");
                setMessages([]);
              }}
              size="sm"
            >
              Chat
            </Button>
            <Button
              variant={activeTab === "insights" ? "default" : "outline"}
              onClick={() => {
                setActiveTab("insights");
                setMessages([]);
              }}
              size="sm"
            >
              Insights
            </Button>
            <Button
              variant={activeTab === "crop" ? "default" : "outline"}
              onClick={() => {
                setActiveTab("crop");
                setMessages([]);
              }}
              size="sm"
            >
              Crop Analysis
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Messages Display */}
          <div className="bg-slate-50 rounded-lg p-4 h-96 overflow-y-auto space-y-3">
            {messages.length === 0 ? (
              <div className="text-center text-slate-500 mt-20">
                {activeTab === "chat" && "Start a conversation with the AI assistant..."}
                {activeTab === "insights" && "Click 'Generate Insights' to analyze your farm..."}
                {activeTab === "crop" && "Click 'Analyze Crop' to diagnose crop health..."}
              </div>
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${
                    msg.role === "user" ? "justify-end" : "justify-start"
                  }`}
                >
                  <div
                    className={`max-w-xs px-4 py-2 rounded-lg ${
                      msg.role === "user"
                        ? "bg-blue-500 text-white"
                        : "bg-slate-200 text-slate-900"
                    }`}
                  >
                    <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                    <p className="text-xs opacity-70 mt-1">
                      {msg.timestamp.toLocaleTimeString()}
                    </p>
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          {activeTab === "chat" && (
            <form onSubmit={handleSendMessage} className="flex gap-2">
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask me anything about farming..."
                disabled={chatLoading}
              />
              <Button
                type="submit"
                disabled={chatLoading || !input.trim()}
                size="icon"
              >
                {chatLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "→"
                )}
              </Button>
            </form>
          )}

          {activeTab === "insights" && (
            <Button
              onClick={handleGenerateInsights}
              disabled={insightsLoading}
              className="w-full"
            >
              {insightsLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                "Generate Insights"
              )}
            </Button>
          )}

          {activeTab === "crop" && (
            <Button
              onClick={handleAnalyzeCrop}
              disabled={cropLoading}
              className="w-full"
            >
              {cropLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                "Analyze Crop Health"
              )}
            </Button>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
