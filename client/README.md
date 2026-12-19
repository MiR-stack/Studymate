# StudyMate Client

Frontend application for StudyMate - A Quizlet-style flashcard application.

## Tech Stack

- **Framework**: [TanStack Start](https://tanstack.com/start) (React-based SSR framework)
- **Routing**: TanStack Router
- **Build Tool**: Vite
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI
- **State Management**: TanStack Query
- **Language**: TypeScript

## Prerequisites

- **Node.js** (v18 or later) - [Install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)
- **npm** (comes with Node.js)
- **API server running** - See [API README](../api/README.md)

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables

Create a `.env` file in the `client/` directory:

```bash
# API server URL
VITE_API_URL=http://localhost:3001
```

**Important**: All Supabase-related variables have been removed. This app uses custom OAuth through the API server.

### 3. Run Development Server

```bash
npm run dev
```

The client will be available at **http://localhost:5173**

## Development

### Available Scripts

- `npm run dev` - Start development server (port 5173)
- `npm run build` - Build for production
- `npm run build:dev` - Build in development mode
- `npm run preview` - Preview production build
- `npm run lint` - Lint code with ESLint
- `npm run format` - Format code with Prettier
- `npm test` - Run tests with Vitest
- `npm run test:watch` - Run tests in watch mode

## Authentication Flow

StudyMate uses OAuth 2.0 (Google/Facebook) with JWT tokens stored in localStorage.

### How it works:

1. User clicks "Continue with Google" on `/auth`
2. Browser redirects to API: `http://localhost:3001/api/auth/google`
3. User authenticates with Google
4. Google redirects back to API callback
5. API creates/updates user in database
6. API redirects to client: `http://localhost:5173/auth/callback?token=...&isNewUser=true`
7. Client extracts token and stores it in localStorage as `authToken`
8. Client navigates to `/home`
9. All subsequent API requests include: `Authorization: Bearer {token}`

### Auth Files:

- `src/lib/auth.ts` - Token management (get/set/clear)
- `src/lib/api.ts` - API client with automatic token injection
- `src/routes/auth.tsx` - Login page
- `src/routes/auth.callback.tsx` - OAuth callback handler

## API Integration

The client communicates with the API server using the `api` object from `src/lib/api.ts`.

**Base URL**: Configured via `VITE_API_URL` env var (defaults to `http://localhost:3001`)

### Example API Usage:

```typescript
import { api } from "@/lib/api";

// Get current user
const user = await api.getMe();

// List study sets
const sets = await api.listSets({ search: "french" });

// Create a new study set
const newSet = await api.createSet({
  title: "French Verbs",
  cards: [
    { term: "être", definition: "to be" },
    { term: "avoir", definition: "to have" },
  ],
});
```

All API methods automatically:

- Include the `Authorization: Bearer {token}` header
- Handle 401 errors by clearing the token and redirecting to login
- Parse JSON responses and throw typed errors

For complete API documentation, see **[API Endpoints](../api/endpoints.md)**

## Project Structure

```
client/
├── public/              # Static assets
├── src/
│   ├── components/      # Reusable UI components
│   │   └── ui/          # Radix UI components (shadcn-style)
│   ├── integrations/    # Legacy Supabase/Lovable files (unused)
│   ├── lib/
│   │   ├── api.ts       # API client
│   │   ├── auth.ts      # Auth helpers
│   │   ├── utils.ts     # Utility functions
│   │   └── error-page.tsx
│   ├── routes/          # TanStack Router routes
│   │   ├── __root.tsx   # Root layout
│   │   ├── index.tsx    # Landing page
│   │   ├── auth.tsx     # Login page
│   │   ├── auth.callback.tsx
│   │   ├── home.tsx     # Main dashboard
│   │   └── ...          # Other routes
│   ├── start.ts         # TanStack Start entry point
│   └── server.ts        # SSR server entry
├── .env                 # Environment variables
├── vite.config.ts       # Vite configuration
├── tailwind.config.ts   # Tailwind CSS config
├── package.json
└── README.md
```

## Full Stack Development

To run the full StudyMate application:

### Terminal 1: Start the API server

```bash
cd ../api
bun run dev
```

✅ API running on http://localhost:3001

### Terminal 2: Start the client dev server

```bash
cd client  # (this directory)
npm run dev
```

✅ Client running on http://localhost:5173

### Then:

1. Open http://localhost:5173
2. Log in via Google OAuth
3. Start creating flashcard sets!

## Testing the Integration

For complete end-to-end integration testing instructions, see:

**[Integration Report](../.agents/tasks/integration-report.md)**

This includes:

- Step-by-step OAuth flow testing
- How to verify API communication
- Debugging CORS issues
- Environment variable reference

## Known Issues / Notes

### Legacy Supabase Integration

This project was originally scaffolded with Lovable Cloud's Supabase integration. Those files remain in `src/integrations/supabase/` and `src/integrations/lovable/` but are **not used** for authentication.

**Current auth**: Custom OAuth (Google/Facebook) via the API server  
**Legacy files**: Supabase middleware, client, and types (safe to remove)

If you encounter console warnings about missing Supabase environment variables, they can be ignored. The `attachSupabaseAuth` middleware in `src/start.ts` can be safely removed if desired.

### `isNewUser` Parameter

The OAuth callback includes an `isNewUser` boolean (`?isNewUser=true`), but the client currently ignores it and always navigates to `/home`. If you want to redirect new users to an onboarding flow, modify `src/routes/auth.callback.tsx`.

## Production Deployment

### Build

```bash
npm run build
```

The build output will be in the `dist/` directory.

### Environment Variables

For production deployment, update:

```bash
VITE_API_URL=https://your-api-domain.com
```

**Important**: The API server must also update its `FRONTEND_URL` to match your production client URL for CORS and OAuth redirects.

### Deployment Options

- **Vercel/Netlify**: Deploy the `dist/` folder as a static site
- **Cloudflare Pages**: Built-in support via Lovable Cloud integration
- **Self-hosted**: Serve `dist/` with nginx, Apache, or any static file server

Ensure the API server's OAuth redirect URIs are updated in Google/Facebook developer consoles to match your production domain.

## Contributing

This project was built with [Lovable](https://lovable.dev). You can continue development in the Lovable editor or work locally with Git.

## License

MIT
