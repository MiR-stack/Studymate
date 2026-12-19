# StudyMate API

Backend API for StudyMate - A Quizlet-style flashcard application.

## Tech Stack

- **Runtime**: Bun
- **Framework**: Hono
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM
- **Validation**: Zod
- **Authentication**: JWT + OAuth (Google & Facebook)

## Setup

### 1. Install Dependencies

```bash
bun install
```

### 2. Environment Variables

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Required environment variables:

- `PORT` - Server port (default: 3001)
- `DATABASE_URL` - PostgreSQL connection string
- `JWT_SECRET` - Secret key for JWT signing (min 32 characters)
- `JWT_EXPIRES_IN` - Token expiration (default: 7d)
- `FRONTEND_URL` - Client dev server URL (default: http://localhost:5173)
- `GOOGLE_CLIENT_ID` - Google OAuth client ID
- `GOOGLE_CLIENT_SECRET` - Google OAuth client secret
- `FACEBOOK_APP_ID` - Facebook app ID (optional)
- `FACEBOOK_APP_SECRET` - Facebook app secret (optional)

### 3. Set Up OAuth Providers

#### Google OAuth

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable Google+ API
4. Create OAuth 2.0 credentials
5. Add authorized redirect URI: `http://localhost:3001/api/auth/google/callback`
6. Copy Client ID and Client Secret to `.env`

#### Facebook OAuth

1. Go to [Facebook Developers](https://developers.facebook.com/)
2. Create a new app or select existing
3. Add Facebook Login product
4. Configure OAuth redirect URI: `http://localhost:3001/api/auth/facebook/callback`
5. Copy App ID and App Secret to `.env`

### 4. Database Setup

```bash
# Generate migration files
bun run db:generate

# Run migrations
bun run db:migrate

# Or push schema directly (development only)
bun run db:push

# Open Drizzle Studio to view/edit data
bun run db:studio
```

### 5. Run Development Server

```bash
bun run dev
```

The API will be available at `http://localhost:3001`

## API Endpoints

### Authentication

#### Google OAuth Flow

```
GET /api/auth/google
```

Redirects to Google OAuth consent screen.

```
GET /api/auth/google/callback
```

Handles Google OAuth callback. Redirects to frontend with token.

#### Facebook OAuth Flow

```
GET /api/auth/facebook
```

Redirects to Facebook OAuth consent screen.

```
GET /api/auth/facebook/callback
```

Handles Facebook OAuth callback. Redirects to frontend with token.

#### Get Current User

```
GET /api/auth/me
Authorization: Bearer <token>
```

Response:

```json
{
  "user": {
    "id": "usr_...",
    "username": "johndoe",
    "displayName": "John Doe",
    "email": "john@example.com",
    "avatarUrl": "https://...",
    "locale": "en-US",
    "timeZone": "UTC",
    "settings": {
      "dailyGoalCards": 20,
      "defaultStudyMode": "flashcards",
      "shuffleByDefault": true,
      "startWith": "term"
    }
  }
}
```

#### Logout

```
POST /api/auth/logout
Authorization: Bearer <token>
```

## Frontend Integration

### OAuth Flow

1. **Frontend initiates OAuth**:

   ```javascript
   window.location.href = "http://localhost:3001/api/auth/google";
   ```

2. **User authenticates** with Google/Facebook

3. **Backend redirects back** to frontend:

   ```
   http://localhost:5173/auth/callback?token=<jwt>&isNewUser=true
   ```

4. **Frontend extracts token** from URL and stores it:

   ```javascript
   const params = new URLSearchParams(window.location.search);
   const token = params.get("token");
   const isNewUser = params.get("isNewUser") === "true";

   // Store token in localStorage or cookie
   localStorage.setItem("authToken", token);
   ```

5. **Use token** in subsequent requests:
   ```javascript
   fetch("http://localhost:3001/api/auth/me", {
     headers: {
       Authorization: `Bearer ${token}`,
     },
   });
   ```

## Database Schema

The database schema is defined in `db/schema.ts` and includes:

- **users** - User accounts
- **user_study_profiles** - Study statistics per user
- **oauth_accounts** - OAuth provider links
- **study_sets** - Flashcard sets
- **cards** - Individual flashcards
- **folders** - Folder organization
- **classrooms** - Class management
- **card_progress** - Spaced repetition state
- **study_sessions** - Study session tracking
- **review_logs** - Answer history

## Project Structure

```
api/
├── db/
│   ├── schema.ts          # Drizzle schema definitions
│   └── index.ts           # Database connection
├── drizzle/
│   └── migrations/        # Generated migrations
├── src/
│   ├── middlewares/
│   │   └── auth.middleware.ts
│   ├── routes/
│   │   └── auth.routes.ts
│   ├── services/
│   │   ├── auth.service.ts
│   │   └── oauth.service.ts
│   ├── utils/
│   │   ├── errors.ts
│   │   ├── jwt.ts
│   │   └── id.ts
│   └── index.ts           # Main server file
├── schemas/               # Zod validation schemas
├── .env.example
├── drizzle.config.ts
├── package.json
└── README.md
```

## Development

### Adding New Routes

1. Create route file in `src/routes/`
2. Import and mount in `src/index.ts`
3. Use `authMiddleware` for protected routes

### Database Changes

1. Modify schema in `db/schema.ts`
2. Generate migration: `bun run db:generate`
3. Apply migration: `bun run db:migrate`

## Production Deployment

1. Set `NODE_ENV=production`
2. Use strong `JWT_SECRET` (min 32 characters)
3. Update OAuth callback URLs to production domain
4. Use connection pooling for database
5. Enable HTTPS
6. Set appropriate CORS origins

## Full Integration Testing

For complete end-to-end testing instructions with the client, see:

**[Integration Report](../.agents/tasks/integration-report.md)**

This includes:

- Manual testing steps for the OAuth flow
- How to verify the client and API are communicating correctly
- Environment variable reference for both projects
- OAuth configuration details

## License

MIT
