// Shared types for the BottleShare app
// Duplicated from backend to avoid cross-project imports

export type Role = "giver" | "collector" | "both";
export type BottleType = "plastic" | "cans" | "glass" | "mixed";
export type ListingStatus = "active" | "pending" | "completed" | "cancelled";
export type PickupStatus = "pending" | "accepted" | "arrived" | "completed" | "cancelled";

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: Role;
  country: string | null;
  city: string | null;
  neighborhood: string | null;
  onboardingComplete: boolean;
  bottlesSaved: number;
  pickupsCompleted: number;
}

export interface UserPublic {
  id: string;
  name: string;
  image: string | null;
  pickupsCompleted: number;
}

export interface Listing {
  id: string;
  userId: string;
  user: UserPublic;
  quantity: number;
  bottleType: BottleType;
  note: string | null;
  imageUrl: string | null;
  country: string;
  city: string;
  neighborhood: string;
  latitude: number;
  longitude: number;
  pickupStart: string;
  pickupEnd: string;
  status: ListingStatus;
  createdAt: string;
  distance?: number;
}

export interface CreateListingData {
  quantity: number;
  bottleType: BottleType;
  note?: string;
  imageUrl?: string;
  country: string;
  city: string;
  neighborhood: string;
  latitude: number;
  longitude: number;
  pickupStart: string;
  pickupEnd: string;
}

export interface PickupRequest {
  id: string;
  listingId: string;
  collectorId: string;
  collector: UserPublic;
  listing?: Listing;
  status: PickupStatus;
  giverConfirmed: boolean;
  collectorConfirmed: boolean;
  createdAt: string;
}

export interface Message {
  id: string;
  pickupRequestId: string;
  senderId: string;
  sender: {
    id: string;
    name: string;
    image: string | null;
  };
  content: string;
  createdAt: string;
}

export interface UserStats {
  bottlesSaved: number;
  pickupsCompleted: number;
  co2Reduced: number;
  badges: Badge[];
  averageRating: number | null;
  totalRatings: number;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  threshold: number;
  earnedAt?: string;
}

export interface OnboardingData {
  role: Role;
  country: string;
  city: string;
  neighborhood: string;
  latitude: number;
  longitude: number;
}
