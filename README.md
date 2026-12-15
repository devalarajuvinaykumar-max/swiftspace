# SwiftSpace — Hyperlocal 10-Minute Interior Design & Consultation Platform

SwiftSpace is a hyperlocal on-demand interior design platform that dispatches vetted interior designers to homes for rapid 10-minute on-site consultations, site measurements, 3D mood boards, and turnkey execution quotes.

---

## Live Deployment & Repository

- **GitHub Repository:** `https://github.com/devalarajuvinaykumar-max/swiftspace`
- **Backend API (Render):** `https://swiftspace-api-u1cu.onrender.com`
- **Health Check:** `https://swiftspace-api-u1cu.onrender.com/api/v1/health`
- **Frontend (Vercel):** `https://<your-vercel-domain>.vercel.app` *(update with your live Vercel URL)*

---

## Tech Stack

### Frontend (`client/`)
- **Framework:** Next.js 16 (App Router) & React
- **Language:** TypeScript
- **Styling:** Tailwind CSS v4 (Minimal architectural palette: Navy `#1F2A44`, Warm Beige `#E8DCC8` / `#F7F3EB`, Soft Gold `#C6A75E`)
- **Real-Time Client:** Socket.io Client

### Backend (`server/`)
- **Runtime & Framework:** Node.js, Express, TypeScript
- **Database:** MongoDB Atlas with Mongoose ODM
- **Authentication & Security:** JWT Access Tokens, HttpOnly Refresh Cookies (`SameSite=None; Secure` in production), `bcryptjs`, Helmet, Rate Limiting, CORS
- **Validation & Logging:** Zod schema validation & structured request logging
- **Real-Time Engine:** Socket.io Server
- **Documents & Media:** PDFKit (for turnkey execution proposals)

---

## Project Architecture

```text
swiftspace/
├── client/                     # Next.js 16 Frontend (Vercel)
│   ├── src/
│   │   ├── app/
│   │   │   ├── page.tsx        # Landing page
│   │   │   ├── login/          # User sign-in
│   │   │   ├── register/       # Multi-role registration (Customer, Designer, Admin)
│   │   │   └── dashboard/
│   │   │       ├── customer/   # Customer booking & live consultation tracker
│   │   │       ├── designer/   # Designer KYC onboarding & active consultation workspace
│   │   │       └── admin/      # Admin KYC approval, city rate cards & Live SLA Monitor
│   │   ├── components/         # Shared UI & DashboardShell
│   │   ├── context/            # AuthContext with single-flight token refresh
│   │   └── lib/                # Typed API client & Socket.io client setup
│   ├── .env.example
│   └── package.json
│
├── server/                     # Node.js + Express + Socket.io API (Render)
│   ├── src/
│   │   ├── config/             # Environment validation (env.ts) & MongoDB connection
│   │   ├── controllers/        # Auth, Designer, RateCard, Booking & Admin handlers
│   │   ├── middlewares/        # JWT auth, RBAC guards, Zod validation, error handling
│   │   ├── models/             # User, DesignerProfile, Booking, SiteMeasurement,
│   │   │                       # MoodBoard, RateCard, Quote, Review
│   │   ├── routes/             # /api/v1/* REST endpoints
│   │   ├── sockets/            # Real-time booking & SLA event broadcasts
│   │   └── server.ts           # Express + HTTP + Socket.io entry point
│   ├── .env.example
│   └── package.json
│
└── README.md
