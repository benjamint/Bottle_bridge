import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useSession } from "@/lib/auth-client";
import { Header } from "@/components/bottleshare/Header";
import { BottomNav } from "@/components/bottleshare/BottomNav";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { UserProfile, Listing, Role } from "@/lib/types";
import { getCountries, getCities, getNeighborhoods } from "@/lib/locations";
import {
  ArrowLeft,
  Loader2,
  Check,
  User,
  MapPin,
  Package,
  Trash2,
  Clock,
  Gift,
  ShoppingBag,
  Users,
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

const roleOptions = [
  {
    value: "giver" as Role,
    icon: Gift,
    title: "Bottle Giver",
    desc: "Share recyclables with collectors",
  },
  {
    value: "collector" as Role,
    icon: ShoppingBag,
    title: "Bottle Collector",
    desc: "Pick up bottles for deposit refunds",
  },
  {
    value: "both" as Role,
    icon: Users,
    title: "Both",
    desc: "Sometimes give, sometimes collect",
  },
];

export default function Settings() {
  const navigate = useNavigate();
  const { data: session } = useSession();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [myListings, setMyListings] = useState<ListingWithRequests[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  // Editable fields
  const [role, setRole] = useState<Role>("giver");
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [neighborhood, setNeighborhood] = useState("");

  // Delete dialog
  const [deleteListingId, setDeleteListingId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const countries = getCountries();
  const cities = country ? getCities(country) : [];
  const neighborhoods = country && city ? getNeighborhoods(country, city) : [];

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profileData, listingsData] = await Promise.all([
          api.get<UserProfile>("/api/users/me"),
          api.get<ListingWithRequests[]>("/api/listings/mine"),
        ]);

        setProfile(profileData);
        setMyListings(listingsData);

        // Set initial values
        setRole(profileData.role);
        if (profileData.country) setCountry(profileData.country);
        if (profileData.city) setCity(profileData.city);
        if (profileData.neighborhood) setNeighborhood(profileData.neighborhood);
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

  const handleCountryChange = (value: string) => {
    setCountry(value);
    setCity("");
    setNeighborhood("");
  };

  const handleCityChange = (value: string) => {
    setCity(value);
    setNeighborhood("");
  };

  const handleSave = async () => {
    setIsSaving(true);

    try {
      await api.patch("/api/users/me", {
        role,
        country,
        city,
        neighborhood,
      });

      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2000);
    } catch (err) {
      console.error("Failed to save settings:", err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteListing = async () => {
    if (!deleteListingId) return;

    setIsDeleting(true);
    try {
      await api.delete(`/api/listings/${deleteListingId}`);
      setMyListings((prev) => prev.filter((l) => l.id !== deleteListingId));
      setDeleteListingId(null);
    } catch (err) {
      console.error("Failed to delete listing:", err);
    } finally {
      setIsDeleting(false);
    }
  };

  const hasChanges =
    profile &&
    (role !== profile.role ||
      country !== (profile.country || "") ||
      city !== (profile.city || "") ||
      neighborhood !== (profile.neighborhood || ""));

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-lg border-b border-border/50">
          <div className="flex items-center h-16 px-4 max-w-lg mx-auto">
            <button onClick={() => navigate(-1)}>
              <ArrowLeft className="w-5 h-5" />
            </button>
            <h1 className="flex-1 text-center font-serif text-lg font-semibold pr-5">
              Settings
            </h1>
          </div>
        </header>
        <main className="pb-24 px-4 max-w-lg mx-auto">
          <div className="space-y-4 pt-4">
            <Skeleton className="h-40 w-full rounded-xl" />
            <Skeleton className="h-32 w-full rounded-xl" />
          </div>
        </main>
        <BottomNav />
      </div>
    );
  }

  const activeListings = myListings.filter((l) => l.status === "active" || l.status === "pending");

  return (
    <div className="min-h-screen bg-background eco-pattern">
      <header className="sticky top-0 z-40 bg-background/95 backdrop-blur-lg border-b border-border/50">
        <div className="flex items-center h-16 px-4 max-w-lg mx-auto">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <h1 className="flex-1 text-center font-serif text-lg font-semibold pr-5">
            Settings
          </h1>
        </div>
      </header>

      <main className="pb-24 px-4 max-w-lg mx-auto py-6 space-y-6">
        {/* User Type */}
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <User className="w-5 h-5 text-primary" />
            </div>
            <h3 className="font-medium">User Type</h3>
          </div>

          <div className="space-y-3">
            {roleOptions.map((option) => (
              <button
                key={option.value}
                onClick={() => setRole(option.value)}
                className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all text-left ${
                  role === option.value
                    ? "border-primary bg-primary/5"
                    : "border-border bg-card hover:border-primary/50"
                }`}
              >
                <div
                  className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${
                    role === option.value
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  <option.icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-foreground">{option.title}</p>
                  <p className="text-sm text-muted-foreground">{option.desc}</p>
                </div>
                {role === option.value && (
                  <Check className="w-5 h-5 text-primary flex-shrink-0" />
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Location */}
        <div className="glass-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
              <MapPin className="w-5 h-5 text-accent" />
            </div>
            <h3 className="font-medium">Location</h3>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Country</Label>
              <Select value={country} onValueChange={handleCountryChange}>
                <SelectTrigger className="h-12 bg-background/50">
                  <SelectValue placeholder="Select country" />
                </SelectTrigger>
                <SelectContent>
                  {countries.map((c) => (
                    <SelectItem key={c} value={c}>
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>City</Label>
                <Select
                  value={city}
                  onValueChange={handleCityChange}
                  disabled={!country}
                >
                  <SelectTrigger className="h-12 bg-background/50">
                    <SelectValue placeholder="Select city" />
                  </SelectTrigger>
                  <SelectContent>
                    {cities.map((c) => (
                      <SelectItem key={c} value={c}>
                        {c}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Neighborhood</Label>
                <Select
                  value={neighborhood}
                  onValueChange={setNeighborhood}
                  disabled={!city}
                >
                  <SelectTrigger className="h-12 bg-background/50">
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {neighborhoods.map((n) => (
                      <SelectItem key={n} value={n}>
                        {n}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>
        </div>

        {/* Save Button */}
        <Button
          onClick={handleSave}
          disabled={isSaving || !hasChanges}
          className="w-full h-12 text-base font-medium"
        >
          {isSaving ? (
            <Loader2 className="w-5 h-5 animate-spin" />
          ) : showSuccess ? (
            <>
              <Check className="w-5 h-5 mr-2" />
              Saved!
            </>
          ) : (
            "Save Changes"
          )}
        </Button>

        {/* My Listings */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <Package className="w-5 h-5 text-primary" />
            </div>
            <h3 className="font-medium">My Listings</h3>
          </div>

          {activeListings.length === 0 ? (
            <div className="glass-card rounded-xl p-6 text-center">
              <div className="w-12 h-12 mx-auto rounded-full bg-muted flex items-center justify-center mb-3">
                <Package className="w-6 h-6 text-muted-foreground" />
              </div>
              <p className="text-muted-foreground text-sm">
                No active listings
              </p>
              <Button
                variant="outline"
                className="mt-4"
                onClick={() => navigate("/create")}
              >
                Post Bottles
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              {activeListings.map((listing) => (
                <div
                  key={listing.id}
                  className="glass-card rounded-xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-lg bg-primary/10 flex flex-col items-center justify-center">
                        <span className="text-lg font-bold text-primary">
                          {listing.quantity}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          bottles
                        </span>
                      </div>
                      <div>
                        <p className="font-medium capitalize">
                          {listing.bottleType}
                        </p>
                        <div className="flex items-center gap-1 text-sm text-muted-foreground">
                          <MapPin className="w-3 h-3" />
                          <span>{listing.neighborhood}</span>
                        </div>
                      </div>
                    </div>
                    <Badge
                      variant="secondary"
                      className={
                        listing.status === "active"
                          ? "bg-primary/10 text-primary"
                          : "bg-amber-500/10 text-amber-600"
                      }
                    >
                      {listing.status}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Clock className="w-4 h-4" />
                    <span>
                      {new Date(listing.pickupStart).toLocaleDateString()} -{" "}
                      {new Date(listing.pickupStart).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>

                  {listing.pickupRequests && listing.pickupRequests.length > 0 && (
                    <p className="text-sm text-primary">
                      {listing.pickupRequests.filter((r) => r.status === "pending").length} pending requests
                    </p>
                  )}

                  {listing.status === "active" && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-destructive hover:bg-destructive/10"
                      onClick={() => setDeleteListingId(listing.id)}
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Cancel Listing
                    </Button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      <BottomNav />

      {/* Delete Confirmation Dialog */}
      <Dialog open={!!deleteListingId} onOpenChange={() => setDeleteListingId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel Listing?</DialogTitle>
            <DialogDescription>
              This will cancel your listing and decline any pending pickup requests.
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteListingId(null)}
              disabled={isDeleting}
            >
              Keep Listing
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteListing}
              disabled={isDeleting}
            >
              {isDeleting ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "Cancel Listing"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
