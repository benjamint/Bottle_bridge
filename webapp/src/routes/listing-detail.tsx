import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Listing, PickupRequest, BottleType } from "@/lib/types";
import {
  ArrowLeft,
  MapPin,
  Clock,
  User,
  Star,
  Loader2,
  Check,
  MessageSquare,
} from "lucide-react";

const bottleTypeConfig: Record<BottleType, { label: string; color: string }> = {
  plastic: { label: "Plastic", color: "bg-blue-500/10 text-blue-600" },
  cans: { label: "Cans", color: "bg-amber-500/10 text-amber-600" },
  glass: { label: "Glass", color: "bg-purple-500/10 text-purple-600" },
  mixed: { label: "Mixed", color: "bg-primary/10 text-primary" },
};

export default function ListingDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: session } = useSession();

  const [listing, setListing] = useState<Listing | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRequesting, setIsRequesting] = useState(false);
  const [hasRequested, setHasRequested] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchListing = async () => {
      if (!id) return;

      try {
        const data = await api.get<Listing>(`/api/listings/${id}`);
        setListing(data);
      } catch (err) {
        setError("Listing not found");
      } finally {
        setIsLoading(false);
      }
    };

    fetchListing();
  }, [id]);

  const handleRequestPickup = async () => {
    if (!id) return;

    setIsRequesting(true);
    setError("");

    try {
      await api.post<PickupRequest>(`/api/pickups/request/${id}`);
      setHasRequested(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to request pickup");
    } finally {
      setIsRequesting(false);
    }
  };

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString([], {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-lg border-b border-border/50">
          <div className="flex items-center h-16 px-4 max-w-lg mx-auto">
            <button onClick={() => navigate(-1)}>
              <ArrowLeft className="w-5 h-5" />
            </button>
          </div>
        </header>
        <main className="px-4 py-6 max-w-lg mx-auto space-y-4">
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </main>
      </div>
    );
  }

  if (error && !listing) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-muted-foreground">{error}</p>
          <Button onClick={() => navigate("/")}>Go Home</Button>
        </div>
      </div>
    );
  }

  if (!listing) return null;

  const typeConfig = bottleTypeConfig[listing.bottleType];
  const isOwnListing = listing.userId === session?.user?.id;

  return (
    <div className="min-h-screen bg-background eco-pattern">
      {/* Header */}
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-lg border-b border-border/50">
        <div className="flex items-center h-16 px-4 max-w-lg mx-auto">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="flex-1 text-center font-serif text-lg font-semibold pr-5">
            Listing Details
          </h1>
        </div>
      </header>

      <main className="px-4 py-6 max-w-lg mx-auto space-y-6">
        {/* Main info card */}
        <div className="glass-card rounded-2xl p-6 space-y-6">
          {/* Quantity & Type */}
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-xl bg-primary/10 flex flex-col items-center justify-center">
                <span className="text-3xl font-bold text-primary">
                  {listing.quantity}
                </span>
                <span className="text-sm text-muted-foreground">bottles</span>
              </div>
              <div>
                <Badge
                  variant="secondary"
                  className={`${typeConfig.color} mb-2`}
                >
                  {typeConfig.label}
                </Badge>
                <p className="text-sm text-muted-foreground">
                  Posted {new Date(listing.createdAt).toLocaleDateString()}
                </p>
              </div>
            </div>
          </div>

          {/* Location */}
          <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-xl">
            <MapPin className="w-5 h-5 text-accent mt-0.5" />
            <div>
              <p className="font-medium">{listing.neighborhood}</p>
              <p className="text-sm text-muted-foreground">{listing.city}</p>
            </div>
          </div>

          {/* Time */}
          <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-xl">
            <Clock className="w-5 h-5 text-primary mt-0.5" />
            <div>
              <p className="font-medium">{formatDate(listing.pickupStart)}</p>
              <p className="text-sm text-muted-foreground">
                {formatTime(listing.pickupStart)} -{" "}
                {formatTime(listing.pickupEnd)}
              </p>
            </div>
          </div>

          {/* Note */}
          {listing.note && (
            <div className="p-4 bg-muted/50 rounded-xl">
              <p className="text-sm italic">"{listing.note}"</p>
            </div>
          )}
        </div>

        {/* Giver info */}
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-4">
            <Avatar className="w-12 h-12">
              <AvatarImage src={listing.user.image || undefined} />
              <AvatarFallback className="bg-muted">
                {listing.user.name.charAt(0).toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <p className="font-medium">{listing.user.name}</p>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Star className="w-4 h-4 text-amber-500" />
                <span>{listing.user.pickupsCompleted} completed</span>
              </div>
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <p className="text-destructive text-sm bg-destructive/10 rounded-lg px-4 py-3">
            {error}
          </p>
        )}

        {/* Actions */}
        {!isOwnListing && !hasRequested && (
          <Button
            onClick={handleRequestPickup}
            disabled={isRequesting}
            className="w-full h-12 text-base font-medium"
          >
            {isRequesting ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              "Request Pickup"
            )}
          </Button>
        )}

        {hasRequested && (
          <div className="text-center space-y-4 p-6 glass-card rounded-2xl">
            <div className="w-16 h-16 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
              <Check className="w-8 h-8 text-primary" />
            </div>
            <div>
              <h3 className="font-serif font-semibold text-lg">
                Request Sent!
              </h3>
              <p className="text-sm text-muted-foreground">
                You'll be notified when the giver accepts
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => navigate("/pickups")}
              className="w-full"
            >
              <MessageSquare className="w-4 h-4 mr-2" />
              View My Pickups
            </Button>
          </div>
        )}

        {isOwnListing && (
          <p className="text-center text-muted-foreground text-sm">
            This is your listing
          </p>
        )}
      </main>
    </div>
  );
}
