import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "@/lib/api";
import { useSession, signOut } from "@/lib/auth-client";
import { Header } from "@/components/bottleshare/Header";
import { BottomNav } from "@/components/bottleshare/BottomNav";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { UserProfile, UserStats } from "@/lib/types";
import {
  Leaf,
  Recycle,
  Star,
  Award,
  Settings,
  LogOut,
  ChevronRight,
  MapPin,
} from "lucide-react";

export default function Profile() {
  const navigate = useNavigate();
  const { data: session } = useSession();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [stats, setStats] = useState<UserStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profileData, statsData] = await Promise.all([
          api.get<UserProfile>("/api/users/me"),
          api.get<UserStats>("/api/users/stats"),
        ]);

        setProfile(profileData);
        setStats(statsData);
      } catch (err) {
        console.error("Failed to fetch profile:", err);
      } finally {
        setIsLoading(false);
      }
    };

    if (session?.user) {
      fetchData();
    }
  }, [session]);

  const handleSignOut = async () => {
    await signOut();
    navigate("/login");
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Header title="Profile" showLogo={false} />
        <main className="pb-24 px-4 max-w-lg mx-auto">
          <div className="space-y-4 pt-4">
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-24 w-full rounded-xl" />
          </div>
        </main>
        <BottomNav />
      </div>
    );
  }

  const roleLabel =
    profile?.role === "giver"
      ? "Bottle Giver"
      : profile?.role === "collector"
      ? "Bottle Collector"
      : "Giver & Collector";

  return (
    <div className="min-h-screen bg-background eco-pattern">
      <Header title="Profile" showLogo={false} />

      <main className="pb-24 px-4 max-w-lg mx-auto py-6 space-y-6">
        {/* Profile card */}
        <div className="glass-card rounded-2xl p-6 text-center">
          <Avatar className="w-20 h-20 mx-auto mb-4">
            <AvatarImage src={session?.user?.image || undefined} />
            <AvatarFallback className="text-2xl bg-primary/10 text-primary">
              {session?.user?.name?.charAt(0).toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>

          <h2 className="text-xl font-serif font-bold">
            {session?.user?.name || "User"}
          </h2>
          <p className="text-muted-foreground text-sm mb-3">
            {session?.user?.email}
          </p>

          <Badge variant="secondary" className="mb-3">
            {roleLabel}
          </Badge>

          {profile?.city && (
            <div className="flex items-center justify-center gap-1 text-sm text-muted-foreground">
              <MapPin className="w-4 h-4" />
              <span>
                {profile.neighborhood}, {profile.city}
              </span>
            </div>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-3">
          <div className="glass-card rounded-xl p-4 text-center">
            <Leaf className="w-6 h-6 text-primary mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">
              {stats?.bottlesSaved || 0}
            </p>
            <p className="text-xs text-muted-foreground">Bottles</p>
          </div>
          <div className="glass-card rounded-xl p-4 text-center">
            <Recycle className="w-6 h-6 text-accent mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">
              {stats?.co2Reduced.toFixed(1) || 0}kg
            </p>
            <p className="text-xs text-muted-foreground">CO₂ saved</p>
          </div>
          <div className="glass-card rounded-xl p-4 text-center">
            <Star className="w-6 h-6 text-amber-500 mx-auto mb-2" />
            <p className="text-2xl font-bold text-foreground">
              {stats?.averageRating?.toFixed(1) || "-"}
            </p>
            <p className="text-xs text-muted-foreground">Rating</p>
          </div>
        </div>

        {/* Badges */}
        {stats?.badges && stats.badges.length > 0 && (
          <div className="glass-card rounded-2xl p-5">
            <div className="flex items-center gap-2 mb-4">
              <Award className="w-5 h-5 text-primary" />
              <h3 className="font-medium">Your Badges</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {stats.badges.map((badge) => (
                <div
                  key={badge.id}
                  className="flex items-center gap-2 px-3 py-2 bg-primary/10 rounded-full"
                >
                  <span>{badge.icon}</span>
                  <span className="text-sm font-medium">{badge.name}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Impact */}
        <div className="glass-card rounded-2xl p-5">
          <h3 className="font-medium mb-4">Your Impact</h3>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
              <span className="text-sm text-muted-foreground">
                Pickups completed
              </span>
              <span className="font-semibold">
                {stats?.pickupsCompleted || 0}
              </span>
            </div>
            <div className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
              <span className="text-sm text-muted-foreground">
                Total ratings
              </span>
              <span className="font-semibold">{stats?.totalRatings || 0}</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-2">
          <button
            onClick={() => navigate("/settings")}
            className="w-full flex items-center justify-between p-4 glass-card rounded-xl hover:bg-muted/50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <Settings className="w-5 h-5 text-muted-foreground" />
              <span>Settings</span>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </button>

          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-between p-4 glass-card rounded-xl hover:bg-destructive/5 transition-colors text-destructive"
          >
            <div className="flex items-center gap-3">
              <LogOut className="w-5 h-5" />
              <span>Sign Out</span>
            </div>
          </button>
        </div>
      </main>

      <BottomNav />
    </div>
  );
}
