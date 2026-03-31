import { useState } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import SupportWidget from "@/components/dashboard/SupportWidget";
import { useAuth } from "@/lib/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { MessageCircle, Phone } from "lucide-react";

export default function SupportPage() {
  const { user } = useAuth();
  const role = (user?.role as "farmer" | "distributor" | "consumer") || "farmer";
  const [activeTab, setActiveTab] = useState<"chat" | "call">("chat");
  const [callPhone, setCallPhone] = useState(user?.phoneNumber || "");
  const [callReason, setCallReason] = useState("");
  const [callSubmitting, setCallSubmitting] = useState(false);

  const handleCallRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!callPhone.trim()) return;
    
    setCallSubmitting(true);
    try {
      // Here you would call the API to request a call
      // await supportAPI.requestCall({ phoneNumber: callPhone, reason: callReason });
      setCallPhone("");
      setCallReason("");
      // Show success message
    } catch (error) {
      console.error("Error requesting call:", error);
    }
    setCallSubmitting(false);
  };

  return (
    <DashboardLayout role={role} showSupportWidget={false}>
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Support Center</h1>
          <p className="text-muted-foreground mt-1">
            Create tickets, track status, and get help from our support team.
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as "chat" | "call")} className="space-y-4">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="chat" className="flex items-center gap-2">
              <MessageCircle className="h-4 w-4" />
              Chat Support
            </TabsTrigger>
            <TabsTrigger value="call" className="flex items-center gap-2">
              <Phone className="h-4 w-4" />
              Request Call
            </TabsTrigger>
          </TabsList>

          <TabsContent value="chat" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>How Chat Support Works</CardTitle>
                <CardDescription>
                  Use ticketed chat to keep all support conversations in one timeline.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                  <li>Send text messages to reach our support team anytime.</li>
                  <li>Replies from support appear in the same conversation thread.</li>
                  <li>Track ticket status and continue from where you left off.</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="border-emerald-200 bg-emerald-50/50">
              <CardContent className="pt-6">
                <p className="text-sm font-medium text-emerald-900">
                  Send text messages and receive support replies in a unified chat timeline.
                </p>
              </CardContent>
            </Card>

            <SupportWidget embedded />
          </TabsContent>

          <TabsContent value="call" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Request a Phone Call</CardTitle>
                <CardDescription>
                  For urgent issues, request a callback from our support team.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <form onSubmit={handleCallRequest} className="space-y-4">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      Phone Number
                    </label>
                    <Input
                      type="tel"
                      value={callPhone}
                      onChange={(e) => setCallPhone(e.target.value)}
                      placeholder={user?.phoneNumber || "Enter your phone number"}
                      className="text-sm"
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                      We will use this number to call you back.
                    </p>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      What is the urgent issue? (optional)
                    </label>
                    <Textarea
                      value={callReason}
                      onChange={(e) => setCallReason(e.target.value)}
                      placeholder="Briefly describe your issue so we are prepared when we call."
                      className="min-h-[100px] text-sm"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={callSubmitting || !callPhone.trim()}
                    className="w-full bg-emerald-700 hover:bg-emerald-800 text-white"
                  >
                    {callSubmitting ? "Sending request..." : "Request a Call"}
                  </Button>
                </form>

                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <p className="text-xs text-blue-900 font-medium mb-2">Expected Response Time</p>
                  <p className="text-xs text-blue-800">
                    Support usually responds to call requests within 1-2 hours during business hours (9 AM - 6 PM IST).
                  </p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
