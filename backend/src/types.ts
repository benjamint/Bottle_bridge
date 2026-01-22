import { z } from "zod";

// User profile
export const UserProfileSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  image: z.string().nullable(),
  role: z.enum(["giver", "collector", "both"]),
  city: z.string().nullable(),
  neighborhood: z.string().nullable(),
  onboardingComplete: z.boolean(),
  bottlesSaved: z.number(),
  pickupsCompleted: z.number(),
});

export type UserProfile = z.infer<typeof UserProfileSchema>;

// Onboarding
export const OnboardingSchema = z.object({
  role: z.enum(["giver", "collector", "both"]),
  country: z.string().min(1),
  city: z.string().min(1),
  neighborhood: z.string().min(1),
  latitude: z.number(),
  longitude: z.number(),
});

export type OnboardingData = z.infer<typeof OnboardingSchema>;

// Listing
export const CreateListingSchema = z.object({
  quantity: z.number().min(1).max(500),
  bottleType: z.enum(["plastic", "cans", "glass", "mixed"]),
  note: z.string().optional(),
  imageUrl: z.string().optional(),
  country: z.string().min(1),
  city: z.string().min(1),
  neighborhood: z.string().min(1),
  latitude: z.number(),
  longitude: z.number(),
  pickupStart: z.string(), // ISO date string
  pickupEnd: z.string(),   // ISO date string
});

export type CreateListingData = z.infer<typeof CreateListingSchema>;

export const ListingSchema = z.object({
  id: z.string(),
  userId: z.string(),
  user: z.object({
    id: z.string(),
    name: z.string(),
    image: z.string().nullable(),
    pickupsCompleted: z.number(),
  }),
  quantity: z.number(),
  bottleType: z.enum(["plastic", "cans", "glass", "mixed"]),
  note: z.string().nullable(),
  city: z.string(),
  neighborhood: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  pickupStart: z.string(),
  pickupEnd: z.string(),
  status: z.enum(["active", "pending", "completed", "cancelled"]),
  createdAt: z.string(),
  distance: z.number().optional(), // km from user
});

export type Listing = z.infer<typeof ListingSchema>;

// Pickup Request
export const PickupRequestSchema = z.object({
  id: z.string(),
  listingId: z.string(),
  collectorId: z.string(),
  collector: z.object({
    id: z.string(),
    name: z.string(),
    image: z.string().nullable(),
    pickupsCompleted: z.number(),
  }),
  listing: ListingSchema.optional(),
  status: z.enum(["pending", "accepted", "arrived", "completed", "cancelled"]),
  giverConfirmed: z.boolean(),
  collectorConfirmed: z.boolean(),
  createdAt: z.string(),
});

export type PickupRequest = z.infer<typeof PickupRequestSchema>;

// Message
export const MessageSchema = z.object({
  id: z.string(),
  pickupRequestId: z.string(),
  senderId: z.string(),
  sender: z.object({
    id: z.string(),
    name: z.string(),
    image: z.string().nullable(),
  }),
  content: z.string(),
  createdAt: z.string(),
});

export type Message = z.infer<typeof MessageSchema>;

export const SendMessageSchema = z.object({
  content: z.string().min(1).max(500),
});

export type SendMessageData = z.infer<typeof SendMessageSchema>;

// Rating
export const CreateRatingSchema = z.object({
  pickupRequestId: z.string(),
  receiverId: z.string(),
  score: z.number().min(1).max(5),
  comment: z.string().optional(),
});

export type CreateRatingData = z.infer<typeof CreateRatingSchema>;

export const RatingSchema = z.object({
  id: z.string(),
  pickupRequestId: z.string(),
  giverId: z.string(),
  receiverId: z.string(),
  score: z.number(),
  comment: z.string().nullable(),
  createdAt: z.string(),
});

export type Rating = z.infer<typeof RatingSchema>;

// Badge
export const BadgeSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  icon: z.string(),
  threshold: z.number(),
  earnedAt: z.string().optional(),
});

export type Badge = z.infer<typeof BadgeSchema>;

// Stats
export const UserStatsSchema = z.object({
  bottlesSaved: z.number(),
  pickupsCompleted: z.number(),
  co2Reduced: z.number(), // in kg
  badges: z.array(BadgeSchema),
  averageRating: z.number().nullable(),
  totalRatings: z.number(),
});

export type UserStats = z.infer<typeof UserStatsSchema>;
