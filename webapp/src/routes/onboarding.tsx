import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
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
  Recycle,
  Gift,
  ShoppingBag,
  Users,
  MapPin,
  ArrowRight,
  ArrowLeft,
  Loader2,
  Check,
} from "lucide-react";
import type { OnboardingData, UserProfile, Role } from "@/lib/types";
import { getCountries, getCities, getNeighborhoods } from "@/lib/locations";

type Step = "welcome" | "role" | "location" | "complete";

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>("welcome");
  const [role, setRole] = useState<Role | null>(null);
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const countries = getCountries();
  const cities = country ? getCities(country) : [];
  const neighborhoods = country && city ? getNeighborhoods(country, city) : [];

  const handleCountryChange = (value: string) => {
    setCountry(value);
    setCity("");
    setNeighborhood("");
  };

  const handleCityChange = (value: string) => {
    setCity(value);
    setNeighborhood("");
  };

  const handleComplete = async () => {
    if (!role || !country || !city || !neighborhood) return;

    setError("");
    setIsLoading(true);

    try {
      const data: OnboardingData = {
        role,
        country,
        city,
        neighborhood,
        latitude: 52.52,
        longitude: 13.405,
      };

      await api.post<UserProfile>("/api/users/onboarding", data);
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to complete setup");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background eco-pattern flex flex-col">
      {/* Decorative elements */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute -top-20 -right-20 w-64 h-64 bg-primary/10 rounded-full blur-3xl animate-float" />
        <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-accent/10 rounded-full blur-3xl animate-float-delayed" />
      </div>

      {/* Progress bar */}
      <div className="relative z-10 p-4">
        <div className="flex items-center gap-2 max-w-md mx-auto">
          {["welcome", "role", "location", "complete"].map((s, i) => (
            <div
              key={s}
              className={`flex-1 h-1.5 rounded-full transition-colors ${
                ["welcome", "role", "location", "complete"].indexOf(step) >= i
                  ? "bg-primary"
                  : "bg-muted"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Main content */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 pb-12">
        <div className="w-full max-w-md">
          {/* Welcome Step */}
          {step === "welcome" && (
            <div className="space-y-8 animate-slide-up">
              <div className="text-center space-y-4">
                <div className="w-20 h-20 mx-auto rounded-2xl bottle-gradient flex items-center justify-center shadow-lg">
                  <Recycle className="w-10 h-10 text-primary-foreground" />
                </div>
                <h1 className="text-3xl font-serif font-bold text-foreground">
                  Welcome to BottleShare
                </h1>
                <p className="text-muted-foreground text-lg leading-relaxed">
                  Connect with neighbors, share recyclables, and help make your city cleaner.
                </p>
              </div>

              <div className="space-y-3">
                {[
                  { icon: Gift, text: "Share bottles you don't need" },
                  { icon: ShoppingBag, text: "Collect bottles for deposit refunds" },
                  { icon: Users, text: "Build a greener community" },
                ].map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-4 p-4 glass-card rounded-xl animate-slide-up"
                    style={{ animationDelay: `${0.1 * (i + 1)}s` }}
                  >
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <item.icon className="w-5 h-5 text-primary" />
                    </div>
                    <span className="text-foreground">{item.text}</span>
                  </div>
                ))}
              </div>

              <Button
                onClick={() => setStep("role")}
                className="w-full h-12 text-base font-medium"
              >
                Get Started
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
          )}

          {/* Role Selection Step */}
          {step === "role" && (
            <div className="space-y-6 animate-slide-up">
              <button
                onClick={() => setStep("welcome")}
                className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>Back</span>
              </button>

              <div className="text-center space-y-2">
                <h1 className="text-2xl font-serif font-bold text-foreground">
                  How will you use BottleShare?
                </h1>
                <p className="text-muted-foreground">
                  You can change this anytime
                </p>
              </div>

              <div className="space-y-3">
                {[
                  {
                    value: "giver" as Role,
                    icon: Gift,
                    title: "I give bottles",
                    desc: "Share recyclables with collectors",
                  },
                  {
                    value: "collector" as Role,
                    icon: ShoppingBag,
                    title: "I collect bottles",
                    desc: "Pick up bottles for deposit refunds",
                  },
                  {
                    value: "both" as Role,
                    icon: Users,
                    title: "Both",
                    desc: "Sometimes give, sometimes collect",
                  },
                ].map((option) => (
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
                      className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 transition-colors ${
                        role === option.value
                          ? "bg-primary text-primary-foreground"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      <option.icon className="w-6 h-6" />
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

              <Button
                onClick={() => setStep("location")}
                disabled={!role}
                className="w-full h-12 text-base font-medium"
              >
                Continue
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </div>
          )}

          {/* Location Step */}
          {step === "location" && (
            <div className="space-y-6 animate-slide-up">
              <button
                onClick={() => setStep("role")}
                className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                <span>Back</span>
              </button>

              <div className="text-center space-y-2">
                <div className="w-14 h-14 mx-auto rounded-xl bg-primary/10 flex items-center justify-center mb-4">
                  <MapPin className="w-7 h-7 text-primary" />
                </div>
                <h1 className="text-2xl font-serif font-bold text-foreground">
                  Where are you located?
                </h1>
                <p className="text-muted-foreground">
                  We'll show you nearby listings
                </p>
              </div>

              <div className="glass-card rounded-2xl p-6 space-y-4">
                <div className="space-y-2">
                  <Label className="text-foreground font-medium">Country</Label>
                  <Select value={country} onValueChange={handleCountryChange}>
                    <SelectTrigger className="h-12 text-base bg-background/50">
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

                <div className="space-y-2">
                  <Label className="text-foreground font-medium">City</Label>
                  <Select
                    value={city}
                    onValueChange={handleCityChange}
                    disabled={!country}
                  >
                    <SelectTrigger className="h-12 text-base bg-background/50">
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
                  <Label className="text-foreground font-medium">Neighborhood</Label>
                  <Select
                    value={neighborhood}
                    onValueChange={setNeighborhood}
                    disabled={!city}
                  >
                    <SelectTrigger className="h-12 text-base bg-background/50">
                      <SelectValue placeholder="Select neighborhood" />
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

                {error && (
                  <p className="text-destructive text-sm bg-destructive/10 rounded-lg px-3 py-2">
                    {error}
                  </p>
                )}
              </div>

              <Button
                onClick={handleComplete}
                disabled={isLoading || !country || !city || !neighborhood}
                className="w-full h-12 text-base font-medium"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    Complete Setup
                    <ArrowRight className="w-5 h-5 ml-2" />
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
