import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useSession } from "@/lib/auth-client";
import { api } from "@/lib/api";
import { Header } from "@/components/bottleshare/Header";
import { BottomNav } from "@/components/bottleshare/BottomNav";
import { ListingCard } from "@/components/bottleshare/ListingCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Listing, UserProfile, BottleType } from "@/lib/types";
import { MapPin, Filter, Plus, Leaf, Bell } from "lucide-react";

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

export default function Home() {
  const navigate = useNavigate();
  const { data: session } = useSession();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [listings, setListings] = useState<Listing[]>([]);
  const [myListings, setMyListings] = useState<ListingWithRequests[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState<BottleType | "all">("all");

  useEffect(() => {
    const fetchData = async () => {
      try {
        // First fetch profile to get user's country/city
        const profileData = await api.get<UserProfile>("/api/users/me");
        setProfile(profileData);

        // Redirect to onboarding if not complete
        if (!profileData.onboardingComplete) {
          navigate("/onboarding");
          return;
        }

        // Fetch listings filtered by user's country and city
        const params = new URLSearchParams();
        if (profileData.country) {
          params.set("country", profileData.country);
        }
        if (profileData.city) {
          params.set("city", profileData.city);
        }

        const isGiver = profileData.role === "giver" || profileData.role === "both";
        const isCollector = profileData.role === "collector" || profileData.role === "both";

        // Fetch in parallel based on role
        const promises: Promise<unknown>[] = [];
        if (isCollector) {
          promises.push(api.get<Listing[]>(`/api/listings?${params.toString()}`));
        }
        if (isGiver) {
          promises.push(api.get<ListingWithRequests[]>("/api/listings/mine"));
        }

        const results = await Promise.all(promises);

        let resultIndex = 0;
        if (isCollector) {
          setListings(results[resultIndex] as Listing[]);
          resultIndex++;
        }
        if (isGiver) {
          setMyListings(results[resultIndex] as ListingWithRequests[]);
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
  }, [session, navigate]);

  const filteredListings =
    filter === "all"
      ? listings
      : listings.filter((l) => l.bottleType === filter);

  const showCollectorView = profile?.role === "collector" || profile?.role === "both";
  const showGiverView = profile?.role === "giver" || profile?.role === "both";

  // Calculate pending requests for givers
  const pendingRequestsCount = myListings.reduce((count, listing) => {
    const pendingRequests = listing.pickupRequests?.filter((r) => r.status === "pending") || [];
    return count + pendingRequests.length;
  }, 0);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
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

  return (
    <div className="min-h-screen bg-background eco-pattern">
      <Header />

      <main className="pb-24 px-4 max-w-lg mx-auto">
        {/* Pending requests notification for givers */}
        {showGiverView && pendingRequestsCount > 0 && (
          <button
            onClick={() => navigate("/pickups")}
            className="w-full mt-4 p-4 glass-card rounded-xl flex items-center gap-3 border-2 border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 transition-colors"
          >
            <div className="w-10 h-10 rounded-full bg-amber-500/20 flex items-center justify-center flex-shrink-0">
              <Bell className="w-5 h-5 text-amber-600" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium text-foreground">
                {pendingRequestsCount} pending request{pendingRequestsCount > 1 ? "s" : ""}
              </p>
              <p className="text-sm text-muted-foreground">
                Collectors want to pick up your bottles
              </p>
            </div>
            <div className="w-6 h-6 rounded-full bg-amber-500 text-white text-sm font-bold flex items-center justify-center">
              {pendingRequestsCount}
            </div>
          </button>
        )}

        {/* Welcome section */}
        <section className="py-6">
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-muted-foreground text-sm">Welcome back,</p>
                <h2 className="text-xl font-serif font-bold">
                  {session?.user?.name || "Friend"}
                </h2>
              </div>
              <div className="flex items-center gap-1 px-3 py-1.5 bg-primary/10 rounded-full">
                <Leaf className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium text-primary">
                  {profile?.bottlesSaved || 0} saved
                </span>
              </div>
            </div>

            {profile?.city && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="w-4 h-4" />
                <span>
                  {profile.neighborhood}, {profile.city}
                </span>
              </div>
            )}

            {showGiverView && (
              <Button
                onClick={() => navigate("/create")}
                className="w-full"
                size="lg"
              >
                <Plus className="w-5 h-5 mr-2" />
                Post Bottles
              </Button>
            )}
          </div>
        </section>

        {/* Listings section */}
        {showCollectorView && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-lg font-semibold">
                Nearby Bottles
              </h3>
              <Select
                value={filter}
                onValueChange={(v) => setFilter(v as BottleType | "all")}
              >
                <SelectTrigger className="w-32 h-9">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All types</SelectItem>
                  <SelectItem value="plastic">Plastic</SelectItem>
                  <SelectItem value="cans">Cans</SelectItem>
                  <SelectItem value="glass">Glass</SelectItem>
                  <SelectItem value="mixed">Mixed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {filteredListings.length === 0 ? (
              <div className="glass-card rounded-xl p-8 text-center">
                <div className="w-16 h-16 mx-auto rounded-full bg-muted flex items-center justify-center mb-4">
                  <MapPin className="w-8 h-8 text-muted-foreground" />
                </div>
                <h4 className="font-medium text-foreground mb-1">
                  No bottles nearby
                </h4>
                <p className="text-sm text-muted-foreground">
                  Check back later for new listings in your area
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredListings.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    onClick={() => navigate(`/listing/${listing.id}`)}
                  />
                ))}
              </div>
            )}
          </section>
        )}

        {/* Giver-only view */}
        {profile?.role === "giver" && (
          <section className="space-y-4">
            <h3 className="font-serif text-lg font-semibold">Your Impact</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="glass-card rounded-xl p-4 text-center">
                <p className="text-3xl font-bold text-primary">
                  {profile.bottlesSaved}
                </p>
                <p className="text-sm text-muted-foreground">Bottles shared</p>
              </div>
              <div className="glass-card rounded-xl p-4 text-center">
                <p className="text-3xl font-bold text-accent">
                  {((profile.bottlesSaved || 0) * 0.02).toFixed(1)}kg
                </p>
                <p className="text-sm text-muted-foreground">CO₂ reduced</p>
              </div>
            </div>
          </section>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
