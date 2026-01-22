import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { PickupRequest, Message } from "@/lib/types";
import { ArrowLeft, Send, Loader2, MapPin } from "lucide-react";

export default function Chat() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: session } = useSession();

  const [pickup, setPickup] = useState<PickupRequest | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;

      try {
        const [pickupData, messagesData] = await Promise.all([
          api.get<PickupRequest>(`/api/pickups/${id}`),
          api.get<Message[]>(`/api/pickups/${id}/messages`),
        ]);

        setPickup(pickupData);
        setMessages(messagesData);
      } catch (err) {
        console.error("Failed to fetch chat:", err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();

    // Poll for new messages every 5 seconds
    pollIntervalRef.current = setInterval(async () => {
      if (!id) return;
      try {
        const messagesData = await api.get<Message[]>(
          `/api/pickups/${id}/messages`
        );
        setMessages(messagesData);
      } catch {
        // Ignore polling errors
      }
    }, 5000);

    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [id]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMessage.trim() || !id || isSending) return;

    setIsSending(true);

    try {
      const message = await api.post<Message>(`/api/pickups/${id}/messages`, {
        content: newMessage.trim(),
      });
      setMessages((prev) => [...prev, message]);
      setNewMessage("");
    } catch (err) {
      console.error("Failed to send message:", err);
    } finally {
      setIsSending(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-lg border-b border-border/50">
          <div className="flex items-center h-16 px-4">
            <button onClick={() => navigate(-1)}>
              <ArrowLeft className="w-5 h-5" />
            </button>
          </div>
        </header>
        <main className="flex-1 p-4 space-y-4">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-3/4 rounded-xl" />
          ))}
        </main>
      </div>
    );
  }

  if (!pickup || !pickup.listing) return null;

  const otherUser =
    session?.user?.id === pickup.collectorId
      ? pickup.listing.user
      : pickup.collector;

  return (
    <div className="h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-lg border-b border-border/50">
        <div className="flex items-center gap-3 h-16 px-4">
          <button
            onClick={() => navigate(-1)}
            className="text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <Avatar className="w-10 h-10">
            <AvatarImage src={otherUser.image || undefined} />
            <AvatarFallback className="bg-muted">
              {otherUser.name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <p className="font-medium">{otherUser.name}</p>
            <div className="flex items-center gap-1 text-xs text-muted-foreground">
              <MapPin className="w-3 h-3" />
              <span>{pickup.listing.neighborhood}</span>
            </div>
          </div>
        </div>
      </header>

      {/* Listing summary */}
      <div className="px-4 py-3 bg-muted/30 border-b border-border/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex flex-col items-center justify-center">
            <span className="text-sm font-bold text-primary">
              {pickup.listing.quantity}
            </span>
          </div>
          <div className="text-sm">
            <p className="font-medium">
              {pickup.listing.quantity} {pickup.listing.bottleType} bottles
            </p>
            <p className="text-muted-foreground">{pickup.listing.note}</p>
          </div>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center text-muted-foreground text-sm py-8">
            <p>No messages yet.</p>
            <p>Say hi to coordinate the pickup!</p>
          </div>
        ) : (
          messages.map((message) => {
            const isOwn = message.senderId === session?.user?.id;

            return (
              <div
                key={message.id}
                className={`flex ${isOwn ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] ${
                    isOwn
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-foreground"
                  } rounded-2xl px-4 py-2.5`}
                >
                  <p className="text-sm">{message.content}</p>
                  <p
                    className={`text-xs mt-1 ${
                      isOwn ? "text-primary-foreground/70" : "text-muted-foreground"
                    }`}
                  >
                    {new Date(message.createdAt).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                </div>
              </div>
            );
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSend}
        className="sticky bottom-0 bg-background border-t border-border/50 p-4"
      >
        <div className="flex gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            placeholder="Type a message..."
            className="flex-1 h-12 bg-muted/50"
            disabled={isSending}
          />
          <Button
            type="submit"
            size="icon"
            className="h-12 w-12"
            disabled={!newMessage.trim() || isSending}
          >
            {isSending ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <Send className="w-5 h-5" />
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
