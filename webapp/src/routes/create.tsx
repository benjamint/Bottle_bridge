import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { uploadFile } from "@/lib/upload";
import { useSession } from "@/lib/auth-client";
import { Header } from "@/components/bottleshare/Header";
import { BottomNav } from "@/components/bottleshare/BottomNav";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CreateListingData, Listing, BottleType, UserProfile } from "@/lib/types";
import { getCountries, getCities, getNeighborhoods } from "@/lib/locations";
import { ArrowLeft, Loader2, Package, Clock, MapPin, Check, Camera, X, Upload } from "lucide-react";

export default function CreateListing() {
  const navigate = useNavigate();
  const { data: session } = useSession();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [quantity, setQuantity] = useState("");
  const [bottleType, setBottleType] = useState<BottleType>("mixed");
  const [note, setNote] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [pickupDate, setPickupDate] = useState("");
  const [pickupStartTime, setPickupStartTime] = useState("");
  const [pickupEndTime, setPickupEndTime] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const countries = getCountries();
  const cities = country ? getCities(country) : [];
  const neighborhoods = country && city ? getNeighborhoods(country, city) : [];

  // Load user's location as default
  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await api.get<UserProfile>("/api/users/me");
        setProfile(data);
        if (data.country) setCountry(data.country);
        if (data.city) setCity(data.city);
        if (data.neighborhood) setNeighborhood(data.neighborhood);
      } catch (err) {
        console.error("Failed to load profile:", err);
      }
    };
    loadProfile();
  }, []);

  const handleCountryChange = (value: string) => {
    setCountry(value);
    setCity("");
    setNeighborhood("");
  };

  const handleCityChange = (value: string) => {
    setCity(value);
    setNeighborhood("");
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file");
      return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
      setError("Image must be smaller than 10MB");
      return;
    }

    setIsUploading(true);
    setError("");

    try {
      const result = await uploadFile(file);
      setImageUrl(result.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload image");
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveImage = () => {
    setImageUrl("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const pickupStart = new Date(`${pickupDate}T${pickupStartTime}`);
      const pickupEnd = new Date(`${pickupDate}T${pickupEndTime}`);

      const data: CreateListingData = {
        quantity: parseInt(quantity),
        bottleType,
        note: note || undefined,
        imageUrl: imageUrl || undefined,
        country,
        city,
        neighborhood,
        latitude: 52.52,
        longitude: 13.405,
        pickupStart: pickupStart.toISOString(),
        pickupEnd: pickupEnd.toISOString(),
      };

      await api.post<Listing>("/api/listings", data);
      setSuccess(true);

      setTimeout(() => {
        navigate("/");
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create listing");
    } finally {
      setIsLoading(false);
    }
  };

  const today = new Date().toISOString().split("T")[0];

  if (success) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4 animate-slide-up">
          <div className="w-20 h-20 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
            <Check className="w-10 h-10 text-primary" />
          </div>
          <h2 className="text-2xl font-serif font-bold text-foreground">
            Listing Posted!
          </h2>
          <p className="text-muted-foreground">
            Collectors nearby will be notified
          </p>
        </div>
      </div>
    );
  }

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
            Post Bottles
          </h1>
        </div>
      </header>

      <main className="pb-24 px-4 max-w-lg mx-auto">
        <form onSubmit={handleSubmit} className="space-y-6 py-6">
          {/* Quantity & Type */}
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Package className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-medium">What are you sharing?</h3>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="quantity">Quantity (estimate)</Label>
                <Input
                  id="quantity"
                  type="number"
                  min="1"
                  max="500"
                  placeholder="e.g., 15"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                  required
                  className="h-12 bg-background/50"
                />
              </div>

              <div className="space-y-2">
                <Label>Type</Label>
                <Select
                  value={bottleType}
                  onValueChange={(v) => setBottleType(v as BottleType)}
                >
                  <SelectTrigger className="h-12 bg-background/50">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="plastic">Plastic</SelectItem>
                    <SelectItem value="cans">Cans</SelectItem>
                    <SelectItem value="glass">Glass</SelectItem>
                    <SelectItem value="mixed">Mixed</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="note">Note (optional)</Label>
              <Textarea
                id="note"
                placeholder="e.g., Outside my apartment lobby"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="resize-none bg-background/50"
                rows={2}
              />
            </div>

            {/* Photo Upload */}
            <div className="space-y-2">
              <Label className="flex items-center gap-2">
                <Camera className="w-4 h-4" />
                Photo (optional)
              </Label>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />

              {imageUrl ? (
                <div className="relative rounded-xl overflow-hidden">
                  <img
                    src={imageUrl}
                    alt="Uploaded bottles"
                    className="w-full h-48 object-cover"
                  />
                  <button
                    type="button"
                    onClick={handleRemoveImage}
                    className="absolute top-2 right-2 w-8 h-8 rounded-full bg-black/50 text-white flex items-center justify-center hover:bg-black/70 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                  className="w-full h-32 border-2 border-dashed border-border rounded-xl flex flex-col items-center justify-center gap-2 hover:bg-muted/50 transition-colors disabled:opacity-50"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-6 h-6 text-muted-foreground animate-spin" />
                      <span className="text-sm text-muted-foreground">Uploading...</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-6 h-6 text-muted-foreground" />
                      <span className="text-sm text-muted-foreground">
                        Tap to upload a photo
                      </span>
                    </>
                  )}
                </button>
              )}

              <p className="text-xs text-muted-foreground">
                Add a photo to help collectors identify your bottles
              </p>
            </div>
          </div>

          {/* Location */}
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center">
                <MapPin className="w-5 h-5 text-accent" />
              </div>
              <h3 className="font-medium">Pickup location</h3>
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

          {/* Time */}
          <div className="glass-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                <Clock className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-medium">Pickup window</h3>
            </div>

            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                min={today}
                value={pickupDate}
                onChange={(e) => setPickupDate(e.target.value)}
                required
                className="h-12 bg-background/50"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="start-time">From</Label>
                <Input
                  id="start-time"
                  type="time"
                  value={pickupStartTime}
                  onChange={(e) => setPickupStartTime(e.target.value)}
                  required
                  className="h-12 bg-background/50"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="end-time">To</Label>
                <Input
                  id="end-time"
                  type="time"
                  value={pickupEndTime}
                  onChange={(e) => setPickupEndTime(e.target.value)}
                  required
                  className="h-12 bg-background/50"
                />
              </div>
            </div>
          </div>

          {error && (
            <p className="text-destructive text-sm bg-destructive/10 rounded-lg px-4 py-3">
              {error}
            </p>
          )}

          <Button
            type="submit"
            disabled={isLoading || !country || !city || !neighborhood}
            className="w-full h-12 text-base font-medium"
          >
            {isLoading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              "Post Listing"
            )}
          </Button>
        </form>
      </main>

      <BottomNav />
    </div>
  );
}
