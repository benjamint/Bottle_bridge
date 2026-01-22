import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { Header } from "@/components/bottleshare/Header";
import { BottomNav } from "@/components/bottleshare/BottomNav";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PickupRequest, Listing, UserProfile } from "@/lib/types";
import {
  Clock,
  MapPin,
  Check,
  X,
  MessageSquare,
  Navigation,
  Package,
} from "lucide-react";

interface ListingWithRequests extends Listing {
  pickupRequests?: Array<{
    id: string;
    collectorId: string;
    collector: {
      id: string;
      name: string;
      image: string | null;
      pickupsCompleted: number;
    };
    status: string;
    createdAt: string;
  }>;
}

const statusConfig: Record<string, { label: string; color: string }> = {
  pending: { label: "Pending", color: "bg-amber-500/10 text-amber-600" },
  accepted: { label: "Accepted", color: "bg-blue-500/10 text-blue-600" },
  arrived: { label: "Arrived", color: "bg-purple-500/10 text-purple-600" },
  completed: { label: "Completed", color: "bg-primary/10 text-primary" },
  cancelled: { label: "Cancelled", color: "bg-muted text-muted-foreground" },
};

export default function Pickups() {
  const navigate = useNavigate();
  const { data: session } = useSession();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [myPickups, setMyPickups] = useState<PickupRequest[]>([]);
  const [myListings, setMyListings] = useState<ListingWithRequests[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<string | null>(null);

  const showCollectorTab = profile?.role === "collector" || profile?.role === "both";
  const showGiverTab = profile?.role === "giver" || profile?.role === "both";

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profileData, pickupsData, listingsData] = await Promise.all([
          api.get<UserProfile>("/api/users/me"),
          api.get<PickupRequest[]>("/api/pickups/mine"),
          api.get<ListingWithRequests[]>("/api/listings/mine"),
        ]);

        console.log("Profile:", profileData);
        console.log("My Listings:", listingsData);
        console.log("My Pickups:", pickupsData);

        setProfile(profileData);
        setMyPickups(pickupsData);
        setMyListings(listingsData);

        // Set default tab based on role
        if (profileData.role === "collector") {
          setActiveTab("collecting");
        } else if (profileData.role === "giver") {
          setActiveTab("giving");
        } else {
          setActiveTab("collecting"); // Default to collecting for "both"
        }
      } catch (err) {
        console.error("Failed to fetch data:", err);
      } finally {
        setIsLoading(false);
      }
    };

    if (session?.user) {
      fetchData();
    }
  }, [session]);

  const handleAcceptRequest = async (requestId: string) => {
    try {
      await api.post(`/api/pickups/${requestId}/accept`);
      // Refresh data
      const [pickupsData, listingsData] = await Promise.all([
        api.get<PickupRequest[]>("/api/pickups/mine"),
        api.get<ListingWithRequests[]>("/api/listings/mine"),
      ]);
      setMyPickups(pickupsData);
      setMyListings(listingsData);
    } catch (err) {
      console.error("Failed to accept request:", err);
    }
  };

  const handleMarkArrived = async (requestId: string) => {
    try {
      await api.post(`/api/pickups/${requestId}/arrived`);
      const pickupsData = await api.get<PickupRequest[]>("/api/pickups/mine");
      setMyPickups(pickupsData);
    } catch (err) {
      console.error("Failed to mark arrived:", err);
    }
  };

  const handleConfirm = async (requestId: string) => {
    try {
      await api.post(`/api/pickups/${requestId}/confirm`);
      const [pickupsData, listingsData] = await Promise.all([
        api.get<PickupRequest[]>("/api/pickups/mine"),
        api.get<ListingWithRequests[]>("/api/listings/mine"),
      ]);
      setMyPickups(pickupsData);
      setMyListings(listingsData);
    } catch (err) {
      console.error("Failed to confirm:", err);
    }
  };

  if (isLoading || !activeTab || !profile) {
    console.log("Still loading...", { isLoading, activeTab, profile });
    return (
      <div className="min-h-screen bg-background">
        <Header title="Pickups" />
        <main className="pb-24 px-4 max-w-lg mx-auto">
          <div className="space-y-4 pt-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32 w-full rounded-xl" />
            ))}
          </div>
        </main>
        <BottomNav />
      </div>
    );
  }

  console.log("Rendering pickups page", {
    profile,
    showGiverTab,
    showCollectorTab,
    myListings,
    myPickups,
    activeTab
  });

  return (
    <div className="min-h-screen bg-background eco-pattern">
      <Header title="Pickups" showLogo={false} />

      <main className="pb-24 px-4 max-w-lg mx-auto py-4">
        {/* Show tabs only if user has both roles */}
        {showCollectorTab && showGiverTab ? (
          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="space-y-4"
          >
            <TabsList className="w-full grid grid-cols-2 h-12">
              <TabsTrigger value="collecting" className="h-10">
                Collecting
              </TabsTrigger>
              <TabsTrigger value="giving" className="h-10">
                Giving
              </TabsTrigger>
            </TabsList>

            {/* Collecting Tab */}
            <TabsContent value="collecting" className="space-y-4">
              {myPickups.length === 0 ? (
                <div className="glass-card rounded-xl p-8 text-center">
                  <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
                    <Package className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h4 className="font-medium text-foreground mb-1">
                    No pickups yet
                  </h4>
                  <p className="text-sm text-muted-foreground mb-4">
                    Browse listings to request pickups
                  </p>
                  <Button onClick={() => navigate("/")}>Browse Listings</Button>
                </div>
              ) : (
                myPickups.map((pickup) => (
                  <PickupCard
                    key={pickup.id}
                    pickup={pickup}
                    isCollector={true}
                    onMarkArrived={() => handleMarkArrived(pickup.id)}
                    onConfirm={() => handleConfirm(pickup.id)}
                    onViewChat={() => navigate(`/chat/${pickup.id}`)}
                  />
                ))
              )}
            </TabsContent>

            {/* Giving Tab */}
            <TabsContent value="giving" className="space-y-4">
              {myListings.length === 0 ? (
                <div className="glass-card rounded-xl p-8 text-center">
                  <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
                    <Package className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h4 className="font-medium text-foreground mb-1">
                    No listings yet
                  </h4>
                  <p className="text-sm text-muted-foreground mb-4">
                    Post bottles to share with collectors
                  </p>
                  <Button onClick={() => navigate("/create")}>
                    Post Bottles
                  </Button>
                </div>
              ) : (
                myListings.map((listing) => (
                  <ListingRequestsCard
                    key={listing.id}
                    listing={listing}
                    onAccept={handleAcceptRequest}
                    onConfirm={handleConfirm}
                    onViewChat={(requestId) => navigate(`/chat/${requestId}`)}
                  />
                ))
              )}
            </TabsContent>
          </Tabs>
        ) : showGiverTab ? (
          /* Giver-only view - no tabs needed */
          <div className="space-y-4">
            <h2 className="font-serif text-lg font-semibold">My Listings</h2>
            {myListings.length === 0 ? (
              <div className="glass-card rounded-xl p-8 text-center">
                <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
                  <Package className="w-8 h-8 text-muted-foreground" />
                </div>
                <h4 className="font-medium text-foreground mb-1">
                  No listings yet
                </h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Post bottles to share with collectors
                </p>
                <Button onClick={() => navigate("/create")}>
                  Post Bottles
                </Button>
              </div>
            ) : (
              myListings.map((listing) => (
                <ListingRequestsCard
                  key={listing.id}
                  listing={listing}
                  onAccept={handleAcceptRequest}
                  onConfirm={handleConfirm}
                  onViewChat={(requestId) => navigate(`/chat/${requestId}`)}
                />
              ))
            )}
          </div>
        ) : (
          /* Collector-only view - no tabs needed */
          <div className="space-y-4">
            <h2 className="font-serif text-lg font-semibold">My Pickups</h2>
            {myPickups.length === 0 ? (
              <div className="glass-card rounded-xl p-8 text-center">
                <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
                  <Package className="w-8 h-8 text-muted-foreground" />
                </div>
                <h4 className="font-medium text-foreground mb-1">
                  No pickups yet
                </h4>
                <p className="text-sm text-muted-foreground mb-4">
                  Browse listings to request pickups
                </p>
                <Button onClick={() => navigate("/")}>Browse Listings</Button>
              </div>
            ) : (
              myPickups.map((pickup) => (
                <PickupCard
                  key={pickup.id}
                  pickup={pickup}
                  isCollector={true}
                  onMarkArrived={() => handleMarkArrived(pickup.id)}
                  onConfirm={() => handleConfirm(pickup.id)}
                  onViewChat={() => navigate(`/chat/${pickup.id}`)}
                />
              ))
            )}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}

interface PickupCardProps {
  pickup: PickupRequest;
  isCollector: boolean;
  onMarkArrived: () => void;
  onConfirm: () => void;
  onViewChat: () => void;
}

function PickupCard({
  pickup,
  isCollector,
  onMarkArrived,
  onConfirm,
  onViewChat,
}: PickupCardProps) {
  const status = statusConfig[pickup.status] || statusConfig.pending;
  const listing = pickup.listing;

  if (!listing) return null;

  return (
    <div className="glass-card rounded-xl p-4 space-y-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-xl bg-primary/10 flex flex-col items-center justify-center">
            <span className="text-xl font-bold text-primary">
              {listing.quantity}
            </span>
            <span className="text-xs text-muted-foreground">bottles</span>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <Avatar className="w-5 h-5">
                <AvatarImage src={listing.user.image || undefined} />
                <AvatarFallback className="text-xs">
                  {listing.user.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium">{listing.user.name}</span>
            </div>
            <div className="flex items-center gap-1 text-sm text-muted-foreground">
              <MapPin className="w-3.5 h-3.5" />
              <span>{listing.neighborhood}</span>
            </div>
          </div>
        </div>
        <Badge variant="secondary" className={status.color}>
          {status.label}
        </Badge>
      </div>

      {/* Actions based on status */}
      {pickup.status === "accepted" && isCollector && (
        <div className="flex gap-2">
          <Button variant="outline" className="flex-1" onClick={onViewChat}>
            <MessageSquare className="w-4 h-4 mr-2" />
            Chat
          </Button>
          <Button className="flex-1" onClick={onMarkArrived}>
            <Navigation className="w-4 h-4 mr-2" />
            I've Arrived
          </Button>
        </div>
      )}

      {pickup.status === "arrived" && (
        <div className="space-y-3">
          <p className="text-sm text-center text-muted-foreground">
            {isCollector
              ? pickup.collectorConfirmed
                ? "Waiting for giver to confirm"
                : "Confirm you received the bottles"
              : pickup.giverConfirmed
              ? "Waiting for collector to confirm"
              : "Confirm the handoff"}
          </p>
          <Button
            className="w-full"
            onClick={onConfirm}
            disabled={
              (isCollector && pickup.collectorConfirmed) ||
              (!isCollector && pickup.giverConfirmed)
            }
          >
            <Check className="w-4 h-4 mr-2" />
            Confirm Handoff
          </Button>
        </div>
      )}

      {pickup.status === "completed" && (
        <div className="text-center text-sm text-primary">
          <Check className="w-4 h-4 inline mr-1" />
          Completed successfully
        </div>
      )}
    </div>
  );
}

interface ListingRequestsCardProps {
  listing: ListingWithRequests;
  onAccept: (requestId: string) => void;
  onConfirm: (requestId: string) => void;
  onViewChat: (requestId: string) => void;
}

function ListingRequestsCard({
  listing,
  onAccept,
  onConfirm,
  onViewChat,
}: ListingRequestsCardProps) {
  const status = statusConfig[listing.status] || statusConfig.active;
  const pendingRequests =
    listing.pickupRequests?.filter((r) => r.status === "pending") || [];
  const acceptedRequest = listing.pickupRequests?.find(
    (r) => r.status === "accepted" || r.status === "arrived"
  );

  return (
    <div className="glass-card rounded-xl p-4 space-y-4">
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-14 h-14 rounded-xl bg-primary/10 flex flex-col items-center justify-center">
            <span className="text-xl font-bold text-primary">
              {listing.quantity}
            </span>
            <span className="text-xs text-muted-foreground">bottles</span>
          </div>
          <div>
            <p className="font-medium">{listing.neighborhood}</p>
            <p className="text-sm text-muted-foreground">{listing.city}</p>
          </div>
        </div>
        <Badge variant="secondary" className={status.color}>
          {listing.status}
        </Badge>
      </div>

      {/* Pending requests */}
      {pendingRequests.length > 0 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">
            {pendingRequests.length} request
            {pendingRequests.length > 1 ? "s" : ""}
          </p>
          {pendingRequests.map((request) => (
            <div
              key={request.id}
              className="flex items-center justify-between p-3 bg-muted/50 rounded-lg"
            >
              <div className="flex items-center gap-2">
                <Avatar className="w-8 h-8">
                  <AvatarImage src={request.collector.image || undefined} />
                  <AvatarFallback className="text-xs">
                    {request.collector.name.charAt(0)}
                  </AvatarFallback>
                </Avatar>
                <div>
                  <p className="text-sm font-medium">
                    {request.collector.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {request.collector.pickupsCompleted} pickups
                  </p>
                </div>
              </div>
              <Button size="sm" onClick={() => onAccept(request.id)}>
                Accept
              </Button>
            </div>
          ))}
        </div>
      )}

      {/* Accepted request */}
      {acceptedRequest && (
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-primary/5 rounded-lg border border-primary/20">
            <div className="flex items-center gap-2">
              <Avatar className="w-8 h-8">
                <AvatarImage
                  src={acceptedRequest.collector.image || undefined}
                />
                <AvatarFallback className="text-xs">
                  {acceptedRequest.collector.name.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium">
                  {acceptedRequest.collector.name}
                </p>
                <p className="text-xs text-primary">
                  {acceptedRequest.status === "arrived"
                    ? "Has arrived!"
                    : "On the way"}
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => onViewChat(acceptedRequest.id)}
            >
              <MessageSquare className="w-4 h-4" />
            </Button>
          </div>

          {acceptedRequest.status === "arrived" && (
            <Button
              className="w-full"
              onClick={() => onConfirm(acceptedRequest.id)}
            >
              <Check className="w-4 h-4 mr-2" />
              Confirm Handoff
            </Button>
          )}
        </div>
      )}

      {listing.status === "completed" && (
        <div className="text-center text-sm text-primary">
          <Check className="w-4 h-4 inline mr-1" />
          Completed
        </div>
      )}
    </div>
  );
}
