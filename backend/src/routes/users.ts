import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { prisma } from "../prisma";
import { auth } from "../auth";
import { OnboardingSchema, CreateRatingSchema } from "../types";

export const usersRouter = new Hono<{
  Variables: {
    user: typeof auth.$Infer.Session.user | null;
    session: typeof auth.$Infer.Session.session | null;
  };
}>();

// Get current user profile
usersRouter.get("/me", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const profile = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      country: true,
      city: true,
      neighborhood: true,
      onboardingComplete: true,
      bottlesSaved: true,
      pickupsCompleted: true,
    },
  });

  if (!profile) {
    return c.json({ error: { message: "User not found", code: "NOT_FOUND" } }, 404);
  }

  return c.json({ data: profile });
});

// Complete onboarding
usersRouter.post("/onboarding", zValidator("json", OnboardingSchema), async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const data = c.req.valid("json");

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      role: data.role,
      country: data.country,
      city: data.city,
      neighborhood: data.neighborhood,
      latitude: data.latitude,
      longitude: data.longitude,
      onboardingComplete: true,
    },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      country: true,
      city: true,
      neighborhood: true,
      onboardingComplete: true,
      bottlesSaved: true,
      pickupsCompleted: true,
    },
  });

  return c.json({ data: updated });
});

// Update user profile
usersRouter.patch("/me", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const body = await c.req.json();

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: {
      name: body.name,
      role: body.role,
      country: body.country,
      city: body.city,
      neighborhood: body.neighborhood,
      latitude: body.latitude,
      longitude: body.longitude,
    },
    select: {
      id: true,
      name: true,
      email: true,
      image: true,
      role: true,
      country: true,
      city: true,
      neighborhood: true,
      onboardingComplete: true,
      bottlesSaved: true,
      pickupsCompleted: true,
    },
  });

  return c.json({ data: updated });
});

// Get user stats
usersRouter.get("/stats", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const userData = await prisma.user.findUnique({
    where: { id: user.id },
    select: {
      bottlesSaved: true,
      pickupsCompleted: true,
      badges: {
        include: {
          badge: true,
        },
      },
      receivedRatings: {
        select: {
          score: true,
        },
      },
    },
  });

  if (!userData) {
    return c.json({ error: { message: "User not found", code: "NOT_FOUND" } }, 404);
  }

  const ratings = userData.receivedRatings;
  const averageRating = ratings.length > 0
    ? ratings.reduce((sum, r) => sum + r.score, 0) / ratings.length
    : null;

  // CO2 estimate: ~0.02kg per bottle
  const co2Reduced = userData.bottlesSaved * 0.02;

  const badges = userData.badges.map((ub) => ({
    id: ub.badge.id,
    name: ub.badge.name,
    description: ub.badge.description,
    icon: ub.badge.icon,
    threshold: ub.badge.threshold,
    earnedAt: ub.earnedAt.toISOString(),
  }));

  return c.json({
    data: {
      bottlesSaved: userData.bottlesSaved,
      pickupsCompleted: userData.pickupsCompleted,
      co2Reduced,
      badges,
      averageRating,
      totalRatings: ratings.length,
    },
  });
});

// Submit rating
usersRouter.post("/ratings", zValidator("json", CreateRatingSchema), async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const data = c.req.valid("json");

  // Verify the pickup request exists and user is part of it
  const pickupRequest = await prisma.pickupRequest.findUnique({
    where: { id: data.pickupRequestId },
    include: { listing: true },
  });

  if (!pickupRequest) {
    return c.json({ error: { message: "Pickup request not found", code: "NOT_FOUND" } }, 404);
  }

  const isGiver = pickupRequest.listing.userId === user.id;
  const isCollector = pickupRequest.collectorId === user.id;

  if (!isGiver && !isCollector) {
    return c.json({ error: { message: "Not authorized to rate this pickup", code: "FORBIDDEN" } }, 403);
  }

  // Check if user already rated
  const existingRating = await prisma.rating.findFirst({
    where: {
      pickupRequestId: data.pickupRequestId,
      giverId: user.id,
    },
  });

  if (existingRating) {
    return c.json({ error: { message: "Already rated", code: "ALREADY_RATED" } }, 400);
  }

  const rating = await prisma.rating.create({
    data: {
      pickupRequestId: data.pickupRequestId,
      giverId: user.id,
      receiverId: data.receiverId,
      score: data.score,
      comment: data.comment,
    },
  });

  return c.json({
    data: {
      id: rating.id,
      pickupRequestId: rating.pickupRequestId,
      giverId: rating.giverId,
      receiverId: rating.receiverId,
      score: rating.score,
      comment: rating.comment,
      createdAt: rating.createdAt.toISOString(),
    },
  });
});

// Get user by ID (public profile)
usersRouter.get("/:id", async (c) => {
  const userId = c.req.param("id");

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      image: true,
      city: true,
      neighborhood: true,
      pickupsCompleted: true,
      bottlesSaved: true,
      badges: {
        include: {
          badge: true,
        },
      },
      receivedRatings: {
        select: {
          score: true,
        },
      },
      createdAt: true,
    },
  });

  if (!user) {
    return c.json({ error: { message: "User not found", code: "NOT_FOUND" } }, 404);
  }

  const ratings = user.receivedRatings;
  const averageRating = ratings.length > 0
    ? ratings.reduce((sum, r) => sum + r.score, 0) / ratings.length
    : null;

  return c.json({
    data: {
      id: user.id,
      name: user.name,
      image: user.image,
      city: user.city,
      neighborhood: user.neighborhood,
      pickupsCompleted: user.pickupsCompleted,
      bottlesSaved: user.bottlesSaved,
      averageRating,
      totalRatings: ratings.length,
      badges: user.badges.map((ub) => ({
        id: ub.badge.id,
        name: ub.badge.name,
        description: ub.badge.description,
        icon: ub.badge.icon,
      })),
      memberSince: user.createdAt.toISOString(),
    },
  });
});
