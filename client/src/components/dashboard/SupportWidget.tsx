import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { HelpCircle, MessageCircle, Phone, Loader2, X } from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { supportAPI } from "@/lib/api";

interface TicketSummary {
  id: number;
  subject: string;
  category: string;
  status: string;
  priority?: string;
  createdAt: string;
  replyCount: number;
}

interface TicketReply {
  id: number;
  message: string;
  isAdmin: boolean;
  userName: string;
  createdAt: string;
}

interface TicketDetail extends TicketSummary {
  description: string;
  resolvedAt?: string | null;
  replies: TicketReply[];
}

interface SupportWidgetProps {
  embedded?: boolean;
}

interface ManagerContact {
  role: string;
  name: string;
  phone?: string | null;
  email?: string | null;
}

interface SupportMetadata {
  managerContacts?: {
    orderManager?: ManagerContact;
    deliveryManager?: ManagerContact;
  };
}

const normalizeReply = (reply: any): TicketReply => {
  const userRole = String(reply?.userRole || reply?.user_role || "").toLowerCase();
  return {
    id: Number(reply?.id ?? Date.now()),
    message: String(reply?.message ?? reply?.text ?? reply?.body ?? ""),
    isAdmin: Boolean(reply?.isAdmin ?? reply?.is_admin ?? userRole === "admin"),
    userName: String(reply?.userName ?? reply?.user_name ?? (userRole === "admin" ? "Support" : "You")),
    createdAt: String(reply?.createdAt ?? reply?.created_at ?? new Date().toISOString()),
  };
};

const normalizeTicketDetail = (data: any): TicketDetail => {
  return {
    id: Number(data?.id ?? 0),
    subject: String(data?.subject ?? ""),
    category: String(data?.category ?? "general"),
    status: String(data?.status ?? "open"),
    priority: data?.priority ? String(data.priority) : undefined,
    createdAt: String(data?.createdAt ?? data?.created_at ?? new Date().toISOString()),
    replyCount: Number(data?.replyCount ?? data?.reply_count ?? (Array.isArray(data?.replies) ? data.replies.length : 0)),
    description: String(data?.description ?? data?.message ?? ""),
    resolvedAt: data?.resolvedAt ?? data?.resolved_at ?? null,
    replies: Array.isArray(data?.replies) ? data.replies.map(normalizeReply) : [],
  };
};

export function SupportWidget({ embedded = false }: SupportWidgetProps) {
  const [open, setOpen] = useState(embedded);
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("general");
  const [activeTicket, setActiveTicket] = useState<TicketDetail | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailView, setDetailView] = useState<"support" | "order" | "delivery">("support");
  const conversationEndRef = useRef<HTMLDivElement | null>(null);
  const queryClient = useQueryClient();

  const {
    data: tickets,
    isLoading: ticketsLoading,
    refetch: refetchTickets,
  } = useQuery<TicketSummary[]>({
    queryKey: ["support-tickets"],
    queryFn: async () => {
      const res = await supportAPI.listTickets();
      const items = res.data.tickets || [];
      return items.map((t: any) => ({
        id: Number(t.id),
        subject: String(t.subject ?? ""),
        category: String(t.category ?? "general"),
        status: String(t.status ?? "open"),
        priority: t.priority ? String(t.priority) : undefined,
        createdAt: String(t.createdAt ?? t.created_at ?? new Date().toISOString()),
        replyCount: Number(t.replyCount ?? t.reply_count ?? 0),
      }));
    },
    enabled: open,
  });

  const { data: supportMetadata } = useQuery<SupportMetadata>({
    queryKey: ["support-metadata"],
    queryFn: async () => {
      const res = await supportAPI.getMetadata();
      return (res.data || {}) as SupportMetadata;
    },
    enabled: open,
    staleTime: 300000,
  });

  const orderManager = supportMetadata?.managerContacts?.orderManager ?? {
    role: "Order Manager",
    name: "Not available",
    phone: null,
    email: null,
  };

  const deliveryManager = supportMetadata?.managerContacts?.deliveryManager ?? {
    role: "Delivery Manager",
    name: "Not available",
    phone: null,
    email: null,
  };

  const createTicketMutation = useMutation({
    mutationFn: async () => {
      const res = await supportAPI.createTicket({
        subject: subject.trim(),
        description: description.trim(),
        category: category || "general",
      });
      return res.data.ticket as TicketDetail;
    },
    onSuccess: () => {
      setSubject("");
      setDescription("");
      queryClient.invalidateQueries({ queryKey: ["support-tickets"] });
    },
  });

  useEffect(() => {
    if (open) {
      refetchTickets();
    }
  }, [open, refetchTickets]);

  const handleCreateTicket = (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;
    createTicketMutation.mutate();
  };

  const loadTicketDetail = async (ticketId: number) => {
    setLoadingDetail(true);
    try {
      const res = await supportAPI.getTicket(ticketId);
      setActiveTicket(normalizeTicketDetail(res.data));
      setDetailView("support");
    } catch {
      setActiveTicket(null);
    }
    setLoadingDetail(false);
  };

  useEffect(() => {
    if (!open || !activeTicket?.id) return;

    const intervalId = window.setInterval(async () => {
      try {
        const res = await supportAPI.getTicket(activeTicket.id);
        setActiveTicket(normalizeTicketDetail(res.data));
      } catch {
        // Keep last known ticket state if refresh fails.
      }
    }, 10000);

    return () => window.clearInterval(intervalId);
  }, [open, activeTicket?.id]);

  useEffect(() => {
    if (!activeTicket) return;
    conversationEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [activeTicket]);

  const getConversationThread = (ticket: TicketDetail) => {
    const rootMessage = {
      id: `ticket-${ticket.id}`,
      isAdmin: false,
      userName: "You",
      message: ticket.description || "",
      createdAt: ticket.createdAt,
    };

    const replies = (ticket.replies || []).map((r) => ({
      id: `reply-${r.id}`,
      isAdmin: Boolean(r.isAdmin),
      userName: r.userName || (r.isAdmin ? "Support" : "You"),
      message: r.message || "",
      createdAt: r.createdAt || ticket.createdAt,
    }));

    return [rootMessage, ...replies].sort(
      (a, b) => {
        const aTime = new Date(a.createdAt).getTime();
        const bTime = new Date(b.createdAt).getTime();
        if (Number.isNaN(aTime) || Number.isNaN(bTime)) return 0;
        return aTime - bTime;
      },
    );
  };

  if (!open && !embedded) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-24 h-14 px-4 bg-emerald-700 hover:bg-emerald-800 text-white rounded-full shadow-lg flex items-center gap-2 transition-all hover:scale-110 z-40"
        title="Open Support"
      >
        <HelpCircle className="h-5 w-5" />
        <span className="text-sm font-medium">Support</span>
      </button>
    );
  }

  return (
    <div
      className={
        embedded
          ? "w-full min-h-[620px] bg-white rounded-lg shadow flex flex-col border border-gray-200"
          : "fixed bottom-6 right-6 w-[420px] max-h-[82vh] bg-white rounded-lg shadow-2xl flex flex-col z-50 border border-gray-200"
      }
    >
      <div className="bg-gradient-to-r from-emerald-700 to-emerald-800 text-white p-4 rounded-t-lg flex items-center justify-between">
        <div className="flex items-center gap-2">
          <HelpCircle className="h-5 w-5" />
          <div>
            <h3 className="font-semibold">Support Center</h3>
            <p className="text-xs text-emerald-100">Create tickets, track status & get help</p>
          </div>
        </div>
        {!embedded && (
          <button
            onClick={() => setOpen(false)}
            className="hover:bg-emerald-900 rounded p-1 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <Card className="border-0 rounded-none flex-1 flex flex-col min-h-0">
        <CardContent className="p-4 space-y-4 flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="grid grid-cols-2 gap-2 text-xs">
            <Button variant="outline" size="sm" className="flex items-center gap-1 justify-center">
              <MessageCircle className="h-3 w-3" />
              Chat (use green icon)
            </Button>
            <Button variant="outline" size="sm" className="flex items-center gap-1 justify-center">
              <Phone className="h-3 w-3" />
              Request a call
            </Button>
          </div>
          <p className="text-[11px] text-gray-500">
            For urgent issues, create a support ticket and our team can call you using the phone number saved in your profile.
          </p>

          <div className="border rounded-lg p-3 bg-amber-50/50 space-y-2">
            <p className="text-xs font-semibold text-amber-900">Manager Details</p>
            <div className="text-[11px] text-amber-900">
              <span className="font-semibold">Order Manager:</span>{" "}
              {orderManager.name}
              {orderManager.phone ? ` | ${orderManager.phone}` : ""}
              {orderManager.email ? ` | ${orderManager.email}` : ""}
            </div>
            <div className="text-[11px] text-amber-900">
              <span className="font-semibold">Delivery Manager:</span>{" "}
              {deliveryManager.name}
              {deliveryManager.phone ? ` | ${deliveryManager.phone}` : ""}
              {deliveryManager.email ? ` | ${deliveryManager.email}` : ""}
            </div>
            {(orderManager.name === "Not available" || deliveryManager.name === "Not available") && (
              <p className="text-[10px] text-amber-700">
                Manager contacts will appear automatically after backend metadata is available.
              </p>
            )}
          </div>

          <form onSubmit={handleCreateTicket} className="space-y-2 border rounded-lg p-3 bg-slate-50">
            <div className="flex items-center justify-between mb-1">
              <span className="text-xs font-semibold text-slate-700">New support ticket</span>
              {createTicketMutation.isPending && (
                <span className="flex items-center gap-1 text-[11px] text-slate-500">
                  <Loader2 className="h-3 w-3 animate-spin" /> Saving...
                </span>
              )}
            </div>
            <Input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Short subject (e.g. Payment issue)"
              className="h-8 text-xs"
            />
            <Textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your issue or question..."
              className="min-h-[70px] text-xs"
            />
            <div className="flex items-center justify-between gap-2">
              <Input
                value={category}
                onChange={(e) => setCategory(e.target.value || "general")}
                placeholder="Category (e.g. orders, payments)"
                className="h-8 text-xs flex-1"
              />
              <Button
                type="submit"
                size="sm"
                disabled={createTicketMutation.isPending || !subject.trim() || !description.trim()}
                className="text-xs px-3"
              >
                Submit
              </Button>
            </div>
          </form>

          <div className="flex-1 flex flex-col border rounded-lg overflow-hidden min-h-0">
            <div className="px-3 py-2 bg-slate-50 border-b flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700">My tickets</span>
              {ticketsLoading && (
                <Loader2 className="h-3 w-3 animate-spin text-slate-500" />
              )}
            </div>
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 min-h-0">
              <ScrollArea className="border-b md:border-b-0 md:border-r h-[220px] md:h-[340px]">
                <div className="p-2 space-y-2">
                  {tickets && tickets.length > 0 ? (
                    tickets.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => loadTicketDetail(t.id)}
                        className="w-full text-left text-xs bg-white hover:bg-slate-50 border rounded-lg px-2 py-2 transition-colors space-y-1"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-slate-800 min-w-0 flex-1 pr-2">
                            <span className="mr-1">#{t.id}</span>
                            <span className="font-normal break-words whitespace-normal">{t.subject}</span>
                          </span>
                          <Badge
                            variant="outline"
                            className="text-[10px] capitalize border-0 bg-slate-100 text-slate-700 shrink-0"
                          >
                            {t.status.replace("_", " ")}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between text-[10px] text-slate-500 gap-2">
                          <span className="capitalize break-words">{t.category || "general"}</span>
                          <span className="shrink-0">{t.replyCount} replies</span>
                        </div>
                      </button>
                    ))
                  ) : (
                    <p className="text-[11px] text-slate-500 px-1 py-4 text-center">
                      No tickets yet. Create one above to reach support.
                    </p>
                  )}
                </div>
              </ScrollArea>
              <div className="h-[260px] md:h-[340px] flex flex-col min-h-0">
                <div className="px-2 py-1 border-b bg-white text-[11px] font-medium text-slate-700">
                  Ticket details
                </div>
                <ScrollArea className="flex-1 min-h-0">
                  <div className="p-2 space-y-2 text-[11px]">
                    {loadingDetail ? (
                      <div className="flex items-center justify-center py-6 text-slate-500 gap-2">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        Loading ticket...
                      </div>
                    ) : !activeTicket ? (
                      <p className="text-slate-500 py-6 text-center">
                        Select a ticket on the left to see its full details and replies.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        <div>
                          <p className="font-semibold text-slate-800 break-words whitespace-normal leading-relaxed">
                            <span className="mr-1">#{activeTicket.id}</span>
                            <span className="font-normal">{activeTicket.subject}</span>
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-1 text-[10px] text-slate-600 leading-relaxed">
                          <Badge variant="outline" className="capitalize border-slate-200">
                            Status: {activeTicket.status.replace("_", " ")}
                          </Badge>
                          <Badge variant="outline" className="capitalize border-slate-200">
                            Category: {activeTicket.category}
                          </Badge>
                          {activeTicket.priority && (
                            <Badge variant="outline" className="capitalize border-slate-200">
                              Priority: {activeTicket.priority}
                            </Badge>
                          )}
                        </div>
                        <div className="border-t pt-2 mt-2">
                          <div className="grid grid-cols-1 md:grid-cols-[96px_1fr] gap-2">
                            <div className="flex md:flex-col gap-1">
                              <button
                                type="button"
                                onClick={() => setDetailView("support")}
                                className={`text-[10px] rounded px-2 py-1 border text-left ${
                                  detailView === "support"
                                    ? "bg-emerald-100 border-emerald-300 text-emerald-900"
                                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                                }`}
                              >
                                Support
                              </button>
                              <button
                                type="button"
                                onClick={() => setDetailView("order")}
                                className={`text-[10px] rounded px-2 py-1 border text-left ${
                                  detailView === "order"
                                    ? "bg-emerald-100 border-emerald-300 text-emerald-900"
                                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                                }`}
                              >
                                Order details
                              </button>
                              <button
                                type="button"
                                onClick={() => setDetailView("delivery")}
                                className={`text-[10px] rounded px-2 py-1 border text-left ${
                                  detailView === "delivery"
                                    ? "bg-emerald-100 border-emerald-300 text-emerald-900"
                                    : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                                }`}
                              >
                                Deliver details
                              </button>
                            </div>

                            <div className="min-h-[160px]">
                              {detailView === "support" && (
                                <div className="space-y-2">
                                  <p className="font-medium text-slate-700 mb-1">Conversation</p>
                                  <div className="max-h-[150px] md:max-h-[190px] overflow-y-auto pr-1 space-y-2">
                                    {getConversationThread(activeTicket).length > 0 ? (
                                      getConversationThread(activeTicket).map((r) => (
                                        <div
                                          key={r.id}
                                          className={`rounded-lg p-2 text-[11px] break-words whitespace-pre-wrap ${
                                            r.isAdmin
                                              ? "bg-emerald-50 border border-emerald-200 ml-4"
                                              : "bg-slate-50 border border-slate-200 mr-4"
                                          }`}
                                        >
                                          <div className="flex items-center justify-between mb-1">
                                            <span className="font-semibold text-slate-800 break-words">
                                              {r.isAdmin ? "Support - Admin reply" : "You - You message"}
                                            </span>
                                          </div>
                                          <p className="text-slate-700">{r.message}</p>
                                        </div>
                                      ))
                                    ) : (
                                      <p className="text-slate-500 text-[11px]">
                                        No replies yet. Our support team will respond here.
                                      </p>
                                    )}
                                    <div ref={conversationEndRef} />
                                  </div>
                                </div>
                              )}

                              {detailView === "order" && (
                                <div className="space-y-2 text-[11px]">
                                  <p className="font-medium text-slate-700">Order details</p>
                                  <div className="rounded border border-slate-200 bg-slate-50 p-2 space-y-1 text-slate-700">
                                    <p><span className="font-semibold">Ticket:</span> #{activeTicket.id}</p>
                                    <p><span className="font-semibold">Subject:</span> {activeTicket.subject}</p>
                                    <p><span className="font-semibold">Category:</span> {activeTicket.category}</p>
                                    <p><span className="font-semibold">Status:</span> {activeTicket.status.replace("_", " ")}</p>
                                    <p><span className="font-semibold">Order manager:</span> {orderManager.name}</p>
                                    {(orderManager.phone || orderManager.email) && (
                                      <p>
                                        <span className="font-semibold">Contact:</span>{" "}
                                        {[orderManager.phone, orderManager.email].filter(Boolean).join(" | ")}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              )}

                              {detailView === "delivery" && (
                                <div className="space-y-2 text-[11px]">
                                  <p className="font-medium text-slate-700">Delivery details</p>
                                  <div className="rounded border border-slate-200 bg-slate-50 p-2 space-y-1 text-slate-700">
                                    <p><span className="font-semibold">Ticket:</span> #{activeTicket.id}</p>
                                    <p><span className="font-semibold">Category:</span> {activeTicket.category}</p>
                                    <p><span className="font-semibold">Priority:</span> {activeTicket.priority || "medium"}</p>
                                    <p><span className="font-semibold">Delivery manager:</span> {deliveryManager.name}</p>
                                    {(deliveryManager.phone || deliveryManager.email) && (
                                      <p>
                                        <span className="font-semibold">Contact:</span>{" "}
                                        {[deliveryManager.phone, deliveryManager.email].filter(Boolean).join(" | ")}
                                      </p>
                                    )}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </ScrollArea>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default SupportWidget;
