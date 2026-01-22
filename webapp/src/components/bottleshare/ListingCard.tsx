import { Listing, BottleType } from "@/lib/types";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MapPin, Clock, Package } from "lucide-react";

interface ListingCardProps {
  listing: Listing;
  onClick?: () => void;
}

const bottleTypeConfig: Record<BottleType, { label: string; color: string }> = {
  plastic: { label: "Plastic", color: "bg-blue-500/10 text-blue-600" },
  cans: { label: "Cans", color: "bg-amber-500/10 text-amber-600" },
  glass: { label: "Glass", color: "bg-purple-500/10 text-purple-600" },
  mixed: { label: "Mixed", color: "bg-primary/10 text-primary" },
};

export function ListingCard({ listing, onClick }: ListingCardProps) {
  const typeConfig = bottleTypeConfig[listing.bottleType];

  const formatTime = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (date.toDateString() === today.toDateString()) {
      return "Today";
    } else if (date.toDateString() === tomorrow.toDateString()) {
      return "Tomorrow";
    }
    return date.toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" });
  };

  return (
    <Card
      className="p-4 hover:shadow-md transition-all cursor-pointer border-border/50 bg-card/80 backdrop-blur-sm"
      onClick={onClick}
    >
      <div className="flex gap-4">
        {/* Quantity indicator */}
        <div className="w-16 h-16 rounded-xl bg-primary/10 flex flex-col items-center justify-center flex-shrink-0">
          <span className="text-2xl font-bold text-primary">{listing.quantity}</span>
          <span className="text-xs text-muted-foreground">bottles</span>
        </div>

        {/* Details */}
        <div className="flex-1 min-w-0 space-y-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Avatar className="w-6 h-6 flex-shrink-0">
                <AvatarImage src={listing.user.image || undefined} />
                <AvatarFallback className="text-xs bg-muted">
                  {listing.user.name.charAt(0).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium truncate">{listing.user.name}</span>
            </div>
            <Badge variant="secondary" className={`${typeConfig.color} flex-shrink-0`}>
              {typeConfig.label}
            </Badge>
          </div>

          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <div className="flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5" />
              <span className="truncate">{listing.neighborhood}</span>
            </div>
            {listing.distance !== undefined && (
              <span className="text-primary font-medium">
                {listing.distance < 1
                  ? `${Math.round(listing.distance * 1000)}m`
                  : `${listing.distance.toFixed(1)}km`}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Clock className="w-3.5 h-3.5" />
            <span>
              {formatDate(listing.pickupStart)} {formatTime(listing.pickupStart)} - {formatTime(listing.pickupEnd)}
            </span>
          </div>

          {listing.note && (
            <p className="text-sm text-muted-foreground truncate">
              "{listing.note}"
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
