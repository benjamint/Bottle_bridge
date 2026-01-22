import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { prisma } from "../prisma";
import { auth } from "../auth";
import { SendMessageSchema } from "../types";

export const pickupsRouter = new Hono<{
  Variables: {
    user: typeof auth.$Infer.Session.user | null;
    session: typeof auth.$Infer.Session.session | null;
  };
}>();

// Get my pickup requests (as collector)
pickupsRouter.get("/mine", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const requests = await prisma.pickupRequest.findMany({
    where: { collectorId: user.id },
    include: {
      listing: {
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
      },
      collector: {
        select: {
          id: true,
          name: true,
          image: true,
          pickupsCompleted: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const result = requests.map((pr) => ({
    id: pr.id,
    listingId: pr.listingId,
    collectorId: pr.collectorId,
    collector: pr.collector,
    listing: {
      id: pr.listing.id,
      userId: pr.listing.userId,
      user: pr.listing.user,
      quantity: pr.listing.quantity,
      bottleType: pr.listing.bottleType,
      note: pr.listing.note,
      imageUrl: pr.listing.imageUrl,
      country: pr.listing.country,
      city: pr.listing.city,
      neighborhood: pr.listing.neighborhood,
      latitude: pr.listing.latitude,
      longitude: pr.listing.longitude,
      pickupStart: pr.listing.pickupStart.toISOString(),
      pickupEnd: pr.listing.pickupEnd.toISOString(),
      status: pr.listing.status,
      createdAt: pr.listing.createdAt.toISOString(),
    },
    status: pr.status,
    giverConfirmed: pr.giverConfirmed,
    collectorConfirmed: pr.collectorConfirmed,
    createdAt: pr.createdAt.toISOString(),
  }));

  return c.json({ data: result });
});

// Request pickup for a listing
pickupsRouter.post("/request/:listingId", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const listingId = c.req.param("listingId");

  const listing = await prisma.listing.findUnique({
    where: { id: listingId },
  });

  if (!listing) {
    return c.json({ error: { message: "Listing not found", code: "NOT_FOUND" } }, 404);
  }

  if (listing.status !== "active") {
    return c.json({ error: { message: "Listing is not available", code: "NOT_AVAILABLE" } }, 400);
  }

  if (listing.userId === user.id) {
    return c.json({ error: { message: "Cannot request your own listing", code: "OWN_LISTING" } }, 400);
  }

  // Check if user already requested
  const existingRequest = await prisma.pickupRequest.findFirst({
    where: {
      listingId,
      collectorId: user.id,
      status: { notIn: ["cancelled"] },
    },
  });

  if (existingRequest) {
    return c.json({ error: { message: "Already requested", code: "ALREADY_REQUESTED" } }, 400);
  }

  const request = await prisma.pickupRequest.create({
    data: {
      listingId,
      collectorId: user.id,
    },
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
  });

  return c.json({
    data: {
      id: request.id,
      listingId: request.listingId,
      collectorId: request.collectorId,
      collector: request.collector,
      status: request.status,
      giverConfirmed: request.giverConfirmed,
      collectorConfirmed: request.collectorConfirmed,
      createdAt: request.createdAt.toISOString(),
    },
  }, 201);
});

// Accept a pickup request (giver only)
pickupsRouter.post("/:id/accept", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const id = c.req.param("id");

  const request = await prisma.pickupRequest.findUnique({
    where: { id },
    include: { listing: true },
  });

  if (!request) {
    return c.json({ error: { message: "Request not found", code: "NOT_FOUND" } }, 404);
  }

  if (request.listing.userId !== user.id) {
    return c.json({ error: { message: "Not authorized", code: "FORBIDDEN" } }, 403);
  }

  // Update listing to pending and decline other requests
  await prisma.$transaction([
    prisma.pickupRequest.update({
      where: { id },
      data: { status: "accepted" },
    }),
    prisma.listing.update({
      where: { id: request.listingId },
      data: { status: "pending" },
    }),
    prisma.pickupRequest.updateMany({
      where: {
        listingId: request.listingId,
        id: { not: id },
        status: "pending",
      },
      data: { status: "cancelled" },
    }),
  ]);

  return c.json({ data: { success: true } });
});

// Mark as arrived (collector only)
pickupsRouter.post("/:id/arrived", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const id = c.req.param("id");

  const request = await prisma.pickupRequest.findUnique({
    where: { id },
  });

  if (!request) {
    return c.json({ error: { message: "Request not found", code: "NOT_FOUND" } }, 404);
  }

  if (request.collectorId !== user.id) {
    return c.json({ error: { message: "Not authorized", code: "FORBIDDEN" } }, 403);
  }

  await prisma.pickupRequest.update({
    where: { id },
    data: { status: "arrived" },
  });

  return c.json({ data: { success: true } });
});

// Confirm completion
pickupsRouter.post("/:id/confirm", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const id = c.req.param("id");

  const request = await prisma.pickupRequest.findUnique({
    where: { id },
    include: { listing: true },
  });

  if (!request) {
    return c.json({ error: { message: "Request not found", code: "NOT_FOUND" } }, 404);
  }

  const isGiver = request.listing.userId === user.id;
  const isCollector = request.collectorId === user.id;

  if (!isGiver && !isCollector) {
    return c.json({ error: { message: "Not authorized", code: "FORBIDDEN" } }, 403);
  }

  const update: any = {};
  if (isGiver) update.giverConfirmed = true;
  if (isCollector) update.collectorConfirmed = true;

  const updated = await prisma.pickupRequest.update({
    where: { id },
    data: update,
  });

  // If both confirmed, mark as completed
  if (
    (updated.giverConfirmed && updated.collectorConfirmed) ||
    (isGiver && updated.collectorConfirmed) ||
    (isCollector && updated.giverConfirmed)
  ) {
    await prisma.$transaction([
      prisma.pickupRequest.update({
        where: { id },
        data: { status: "completed", giverConfirmed: true, collectorConfirmed: true },
      }),
      prisma.listing.update({
        where: { id: request.listingId },
        data: { status: "completed" },
      }),
      prisma.user.update({
        where: { id: request.listing.userId },
        data: {
          bottlesSaved: { increment: request.listing.quantity },
          pickupsCompleted: { increment: 1 },
        },
      }),
      prisma.user.update({
        where: { id: request.collectorId },
        data: {
          pickupsCompleted: { increment: 1 },
        },
      }),
    ]);
  }

  return c.json({ data: { success: true, completed: updated.giverConfirmed && updated.collectorConfirmed } });
});

// Cancel a pickup request
pickupsRouter.post("/:id/cancel", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const id = c.req.param("id");

  const request = await prisma.pickupRequest.findUnique({
    where: { id },
    include: { listing: true },
  });

  if (!request) {
    return c.json({ error: { message: "Request not found", code: "NOT_FOUND" } }, 404);
  }

  const isGiver = request.listing.userId === user.id;
  const isCollector = request.collectorId === user.id;

  if (!isGiver && !isCollector) {
    return c.json({ error: { message: "Not authorized", code: "FORBIDDEN" } }, 403);
  }

  await prisma.$transaction([
    prisma.pickupRequest.update({
      where: { id },
      data: { status: "cancelled" },
    }),
    prisma.listing.update({
      where: { id: request.listingId },
      data: { status: "active" },
    }),
  ]);

  return c.json({ data: { success: true } });
});

// Get single pickup request
pickupsRouter.get("/:id", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const id = c.req.param("id");

  const request = await prisma.pickupRequest.findUnique({
    where: { id },
    include: {
      listing: {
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
      },
      collector: {
        select: {
          id: true,
          name: true,
          image: true,
          pickupsCompleted: true,
        },
      },
    },
  });

  if (!request) {
    return c.json({ error: { message: "Request not found", code: "NOT_FOUND" } }, 404);
  }

  // Only giver and collector can see details
  const isGiver = request.listing.userId === user.id;
  const isCollector = request.collectorId === user.id;

  if (!isGiver && !isCollector) {
    return c.json({ error: { message: "Not authorized", code: "FORBIDDEN" } }, 403);
  }

  return c.json({
    data: {
      id: request.id,
      listingId: request.listingId,
      collectorId: request.collectorId,
      collector: request.collector,
      listing: {
        id: request.listing.id,
        userId: request.listing.userId,
        user: request.listing.user,
        quantity: request.listing.quantity,
        bottleType: request.listing.bottleType,
        note: request.listing.note,
        imageUrl: request.listing.imageUrl,
        country: request.listing.country,
        city: request.listing.city,
        neighborhood: request.listing.neighborhood,
        latitude: request.listing.latitude,
        longitude: request.listing.longitude,
        pickupStart: request.listing.pickupStart.toISOString(),
        pickupEnd: request.listing.pickupEnd.toISOString(),
        status: request.listing.status,
        createdAt: request.listing.createdAt.toISOString(),
      },
      status: request.status,
      giverConfirmed: request.giverConfirmed,
      collectorConfirmed: request.collectorConfirmed,
      createdAt: request.createdAt.toISOString(),
    },
  });
});

// Get messages for a pickup request
pickupsRouter.get("/:id/messages", async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const id = c.req.param("id");

  const request = await prisma.pickupRequest.findUnique({
    where: { id },
    include: { listing: true },
  });

  if (!request) {
    return c.json({ error: { message: "Request not found", code: "NOT_FOUND" } }, 404);
  }

  const isGiver = request.listing.userId === user.id;
  const isCollector = request.collectorId === user.id;

  if (!isGiver && !isCollector) {
    return c.json({ error: { message: "Not authorized", code: "FORBIDDEN" } }, 403);
  }

  const messages = await prisma.message.findMany({
    where: { pickupRequestId: id },
    include: {
      sender: {
        select: {
          id: true,
          name: true,
          image: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
  });

  const result = messages.map((m) => ({
    id: m.id,
    pickupRequestId: m.pickupRequestId,
    senderId: m.senderId,
    sender: m.sender,
    content: m.content,
    createdAt: m.createdAt.toISOString(),
  }));

  return c.json({ data: result });
});

// Send a message
pickupsRouter.post("/:id/messages", zValidator("json", SendMessageSchema), async (c) => {
  const user = c.get("user");
  if (!user) return c.json({ error: { message: "Unauthorized", code: "UNAUTHORIZED" } }, 401);

  const id = c.req.param("id");
  const data = c.req.valid("json");

  const request = await prisma.pickupRequest.findUnique({
    where: { id },
    include: { listing: true },
  });

  if (!request) {
    return c.json({ error: { message: "Request not found", code: "NOT_FOUND" } }, 404);
  }

  const isGiver = request.listing.userId === user.id;
  const isCollector = request.collectorId === user.id;

  if (!isGiver && !isCollector) {
    return c.json({ error: { message: "Not authorized", code: "FORBIDDEN" } }, 403);
  }

  // Only allow messages for accepted requests
  if (!["accepted", "arrived"].includes(request.status)) {
    return c.json({ error: { message: "Cannot send message for this pickup status", code: "INVALID_STATUS" } }, 400);
  }

  const message = await prisma.message.create({
    data: {
      pickupRequestId: id,
      senderId: user.id,
      content: data.content,
    },
    include: {
      sender: {
        select: {
          id: true,
          name: true,
          image: true,
        },
      },
    },
  });

  return c.json({
    data: {
      id: message.id,
      pickupRequestId: message.pickupRequestId,
      senderId: message.senderId,
      sender: message.sender,
      content: message.content,
      createdAt: message.createdAt.toISOString(),
    },
  }, 201);
});
