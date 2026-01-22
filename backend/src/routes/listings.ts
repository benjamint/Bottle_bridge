import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { prisma } from "../prisma";
import { auth } from "../auth";
import { CreateListingSchema } from "../types";
import { z } from "zod";

export const listingsRouter = new Hono<{
  Variables: {
    user: typeof auth.$Infer.Session.user | null;
    session: typeof auth.$Infer.Session.session | null;
  };
}>();

// Haversine formula to calculate distance between two coordinates
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Get all active listings with filters
listingsRouter.get("/", async (c) => {
  const user = c.get("user");

  const city = c.req.query("city");
  const maxDistance = c.req.query("maxDistance");
  const minQuantity = c.req.query("minQuantity");
  const bottleType = c.req.query("bottleType");
  const lat = c.req.query("lat");
  const lng = c.req.query("lng");

  const where: any = {
    status: "active",
    pickupEnd: { gte: new Date() },
  };

  if (city) {
    where.city = city;
  }

  if (minQuantity) {
    where.quantity = { gte: parseInt(minQuantity) };
  }

  if (bottleType && bottleType !== "all") {
    where.bottleType = bottleType;
  }

  // Get user's location for filtering
  const country = c.req.query("country");

  if (country) {
    where.country = country;
  }

  const listings = await prisma.listing.findMany({
    where,
    include: {
      user: {
        select: {
          id: true,
          name: true,
          image: true,
          pickupsCompleted: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 50,
  });

  let result = listings.map((listing) => ({
    id: listing.id,
    userId: listing.userId,
    user: listing.user,
    quantity: listing.quantity,
    bottleType: listing.bottleType,
    note: listing.note,
    imageUrl: listing.imageUrl,
    country: listing.country,
    city: listing.city,
    neighborhood: listing.neighborhood,
    latitude: listing.latitude,
    longitude: listing.longitude,
    pickupStart: listing.pickupStart.toISOString(),
    pickupEnd: listing.pickupEnd.toISOString(),
    status: listing.status,
    createdAt: listing.createdAt.toISOString(),
    distance: lat && lng
      ? calculateDistance(parseFloat(lat), parseFloat(lng), listing.latitude, listing.longitude)
      : undefined,
  }));

  // Filter by distance if user location provided
  if (lat && lng && maxDistance) {
    const maxDist = parseFloat(maxDistance);
    result = result.filter((l) => l.distance !== undefined && l.distance <= maxDist);
  }

  // Sort by distance if available
  if (lat && lng) {
    result.sort((a, b) => (a.distance || 0) - (b.distance || 0));
  }

  return c.json({ data: result });
});

// Get my listings (as giver)
listingsRouter.get("/mine", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const listings = await prisma.listing.findMany({
    where: { userId: user.id },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          image: true,
          pickupsCompleted: true,
        },
      },
      pickupRequests: {
        include: {
          collector: {
            select: {
              id: true,
              name: true,
              image: true,
              pickupsCompleted: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const result = listings.map((listing) => ({
    id: listing.id,
    userId: listing.userId,
    user: listing.user,
    quantity: listing.quantity,
    bottleType: listing.bottleType,
    note: listing.note,
    imageUrl: listing.imageUrl,
    country: listing.country,
    city: listing.city,
    neighborhood: listing.neighborhood,
    latitude: listing.latitude,
    longitude: listing.longitude,
    pickupStart: listing.pickupStart.toISOString(),
    pickupEnd: listing.pickupEnd.toISOString(),
    status: listing.status,
    createdAt: listing.createdAt.toISOString(),
    pickupRequests: listing.pickupRequests.map((pr) => ({
      id: pr.id,
      collectorId: pr.collectorId,
      collector: pr.collector,
      status: pr.status,
      createdAt: pr.createdAt.toISOString(),
    })),
  }));

  return c.json({ data: result });
});

// Create a new listing
listingsRouter.post("/", zValidator("json", CreateListingSchema), async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const data = c.req.valid("json");

  const listing = await prisma.listing.create({
    data: {
      userId: user.id,
      quantity: data.quantity,
      bottleType: data.bottleType,
      note: data.note,
      imageUrl: data.imageUrl,
      country: data.country,
      city: data.city,
      neighborhood: data.neighborhood,
      latitude: data.latitude,
      longitude: data.longitude,
      pickupStart: new Date(data.pickupStart),
      pickupEnd: new Date(data.pickupEnd),
    },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          image: true,
          pickupsCompleted: true,
        },
      },
    },
  });

  return c.json({
    data: {
      id: listing.id,
      userId: listing.userId,
      user: listing.user,
      quantity: listing.quantity,
      bottleType: listing.bottleType,
      note: listing.note,
      imageUrl: listing.imageUrl,
      country: listing.country,
      city: listing.city,
      neighborhood: listing.neighborhood,
      latitude: listing.latitude,
      longitude: listing.longitude,
      pickupStart: listing.pickupStart.toISOString(),
      pickupEnd: listing.pickupEnd.toISOString(),
      status: listing.status,
      createdAt: listing.createdAt.toISOString(),
    },
  }, 201);
});

// Get single listing by ID
listingsRouter.get("/:id", async (c) => {
  const id = c.req.param("id");

  const listing = await prisma.listing.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          image: true,
          pickupsCompleted: true,
        },
      },
    },
  });

  if (!listing) {
    return c.json({ error: { message: "Listing not found", code: "NOT_FOUND" } }, 404);
  }

  return c.json({
    data: {
      id: listing.id,
      userId: listing.userId,
      user: listing.user,
      quantity: listing.quantity,
      bottleType: listing.bottleType,
      note: listing.note,
      imageUrl: listing.imageUrl,
      country: listing.country,
      city: listing.city,
      neighborhood: listing.neighborhood,
      latitude: listing.latitude,
      longitude: listing.longitude,
      pickupStart: listing.pickupStart.toISOString(),
      pickupEnd: listing.pickupEnd.toISOString(),
      status: listing.status,
      createdAt: listing.createdAt.toISOString(),
    },
  });
});

// Cancel a listing
listingsRouter.delete("/:id", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const id = c.req.param("id");

  const listing = await prisma.listing.findUnique({
    where: { id },
  });

  if (!listing) {
    return c.json({ error: { message: "Listing not found", code: "NOT_FOUND" } }, 404);
  }

  if (listing.userId !== user.id) {
    return c.json({ error: { message: "Not authorized", code: "FORBIDDEN" } }, 403);
  }

  await prisma.listing.update({
    where: { id },
    data: { status: "cancelled" },
  });

  return c.body(null, 204);
});
