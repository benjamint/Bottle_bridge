# BottleShare

A community app for sharing recyclable bottles and cans. BottleShare connects people who have recyclables with collectors who want them for deposit refunds.

## Features

### For Bottle Givers
- Post bottles with quantity, type, and pickup window
- Add optional photo URL to help collectors identify bottles
- Accept collector requests
- In-app chat to coordinate pickup
- Confirm handoff completion
- Manage and cancel your listings from Settings

### For Bottle Collectors
- Browse nearby bottle listings (filtered by your country and city)
- Filter by type (plastic, cans, glass, mixed)
- Request pickups
- Navigate to pickup locations
- Chat with givers

### Trust & Safety
- User ratings after each exchange
- Pickup completion confirmation from both parties
- Community badges for active participants

### Settings
- Change user type (Giver / Collector / Both)
- Update location (Country / City / Neighborhood)
- View and manage your active listings
- Cancel listings when needed

## Supported Locations

The app currently supports:
- **Hungary**: Budapest (all 23 districts), Debrecen, Szeged, Miskolc, Pécs
- **Germany**: Berlin (20 neighborhoods)

## Tech Stack

**Frontend (webapp/)**
- React + Vite
- Tailwind CSS + shadcn/ui
- React Router
- TanStack Query
- Better Auth client

**Backend (backend/)**
- Bun runtime
- Hono framework
- Prisma ORM with SQLite
- Better Auth with Email OTP

## Project Structure

```
webapp/
├── src/
│   ├── routes/          # Page components
│   │   ├── login.tsx
│   │   ├── verify-otp.tsx
│   │   ├── onboarding.tsx
│   │   ├── home.tsx
│   │   ├── create.tsx
│   │   ├── listing-detail.tsx
│   │   ├── pickups.tsx
│   │   ├── chat.tsx
│   │   ├── profile.tsx
│   │   └── settings.tsx
│   ├── components/
│   │   ├── bottleshare/ # App-specific components
│   │   └── ui/          # shadcn/ui components
│   └── lib/
│       ├── api.ts       # API client
│       ├── auth-client.ts
│       ├── types.ts     # Shared TypeScript types
│       └── locations.ts # Supported countries/cities

backend/
├── src/
│   ├── routes/
│   │   ├── listings.ts  # Bottle listings CRUD
│   │   ├── pickups.ts   # Pickup requests & chat
│   │   └── users.ts     # User profile & onboarding
│   ├── auth.ts          # Better Auth config
│   ├── prisma.ts        # Database client
│   └── types.ts         # Zod schemas
└── prisma/
    └── schema.prisma    # Database schema
```

## User Flows

### Onboarding
1. Enter email → Receive OTP → Verify
2. Choose role (Giver / Collector / Both)
3. Select country, city, and neighborhood from dropdown
4. Start using the app

### Posting Bottles (Giver)
1. Tap "Post Bottles"
2. Enter quantity and type
3. Add optional note and photo URL
4. Select pickup location (country/city/neighborhood pre-filled from profile)
5. Set pickup time window
6. Publish listing

### Requesting Pickup (Collector)
1. Browse listings feed (filtered by your country and city)
2. View listing details
3. Request pickup
4. Wait for giver acceptance
5. Chat to coordinate
6. Mark arrival
7. Confirm handoff

### Managing Settings
1. Go to Profile → Settings
2. Change user type if needed
3. Update location (country/city/neighborhood)
4. View and cancel your active listings

## Design System

The app uses a warm, eco-friendly color palette:
- **Primary**: Deep forest green (#3d6b5c)
- **Accent**: Terracotta orange
- **Background**: Warm off-white
- **Typography**: DM Sans (body), Fraunces (headings)
