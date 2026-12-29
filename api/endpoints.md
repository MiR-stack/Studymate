# StudyMate API Endpoints

Base URL: `http://localhost:3000/api`

| Resource   | Prefix               | Auth                              |
| ---------- | -------------------- | --------------------------------- |
| Auth       | `/auth`              | OAuth + Bearer for `/me`          |
| Study sets | `/sets`              | Bearer (`GET /sets/:id` optional) |
| Cards      | `/sets/:setId/cards` | Bearer                            |
| Folders    | `/folders`           | Bearer                            |
| Study      | `/study`             | Bearer                            |
| Home feed  | `/me`                | Bearer                            |
| Progress   | `/progress`          | Bearer                            |

## Authentication Endpoints

### Google OAuth Login

**Start OAuth Flow**

```http
GET /auth/google
```

Redirects user to Google OAuth consent screen. After user approves, Google redirects to callback URL.

**OAuth Callback**

```http
GET /auth/google/callback?code={authCode}
```

Handles Google OAuth callback and redirects to frontend:

```
{FRONTEND_URL}/auth/callback?token={jwt}&isNewUser={boolean}
```

---

### Facebook OAuth Login

**Start OAuth Flow**

```http
GET /auth/facebook
```

Redirects user to Facebook OAuth consent screen. After user approves, Facebook redirects to callback URL.

**OAuth Callback**

```http
GET /auth/facebook/callback?code={authCode}
```

Handles Facebook OAuth callback and redirects to frontend:

```
{FRONTEND_URL}/auth/callback?token={jwt}&isNewUser={boolean}
```

---

### Get Current User

```http
GET /auth/me
Authorization: Bearer {token}
```

**Response** (200 OK)

```json
{
  "user": {
    "id": "usr_abc123",
    "username": "johndoe",
    "displayName": "John Doe",
    "email": "john@example.com",
    "avatarUrl": "https://lh3.googleusercontent.com/...",
    "locale": "en-US",
    "timeZone": "America/New_York",
    "settings": {
      "dailyGoalCards": 20,
      "defaultStudyMode": "flashcards",
      "shuffleByDefault": true,
      "startWith": "term"
    }
  }
}
```

**Error Response** (401 Unauthorized)

```json
{
  "error": "Unauthorized",
  "code": "UNAUTHORIZED"
}
```

---

### Logout

```http
POST /auth/logout
Authorization: Bearer {token}
```

**Response** (200 OK)

```json
{
  "message": "Logged out successfully"
}
```

> Note: This endpoint validates the token but doesn't invalidate it server-side. The client should delete the token from storage.

---

## Conventions

All endpoints below (except public `GET /sets/:id` for `public` sets) require:

```http
Authorization: Bearer {token}
Content-Type: application/json
```

Timestamps are Unix milliseconds. Card sides are objects:

```json
{ "text": "bonjour", "imageUrl": "https://...", "audioUrl": "https://..." }
```

`imageUrl` and `audioUrl` are optional. Write endpoints also accept a plain string for `term` / `definition`.

---

## Study Sets

### List sets

```http
GET /sets?search={q}&sort={updatedAt|createdAt|title|cardCount}&tag={tag}
```

Returns study sets owned by the current user (soft-deleted sets are omitted).

**Query**

| Param    | Description                                              |
| -------- | -------------------------------------------------------- |
| `search` | Case-insensitive match on title or description           |
| `sort`   | `updatedAt` (default), `createdAt`, `title`, `cardCount` |
| `tag`    | Exact tag match (tags are stored lowercase)              |

**Response** (200)

```json
{
  "sets": [
    {
      "id": "set_abc123",
      "ownerId": "usr_abc123",
      "title": "French verbs",
      "description": "Common irregulars",
      "termLanguage": "fr",
      "definitionLanguage": "en",
      "visibility": "private",
      "editableBy": "owner",
      "tags": ["french", "verbs"],
      "cardCount": 12,
      "createdAt": 1734600000000,
      "updatedAt": 1734600000000
    }
  ]
}
```

---

### Create set

```http
POST /sets
```

**Body**

```json
{
  "title": "French verbs",
  "description": "Common irregulars",
  "termLanguage": "fr",
  "definitionLanguage": "en",
  "visibility": "private",
  "editableBy": "owner",
  "tags": ["french"],
  "coverImageUrl": "https://example.com/cover.png",
  "cards": [
    { "term": "être", "definition": "to be" },
    {
      "term": { "text": "avoir" },
      "definition": { "text": "to have" },
      "hint": "auxiliary",
      "notes": "avoir + pp"
    }
  ]
}
```

Only `title` is required. `visibility` defaults to `private` (`private` | `password` | `class` | `public`). `editableBy` defaults to `owner` (`owner` | `password`).

**Response** (201) — `{ "set": { ...set, "cards": [...] } }`

---

### Import set

```http
POST /sets/import
```

Parses cards from raw text or CSV and creates a set.

**Body**

```json
{
  "title": "Imported vocab",
  "description": "From class notes",
  "format": "csv",
  "content": "être,to be\navoir,to have"
}
```

| Field     | Description                      |
| --------- | -------------------------------- |
| `content` | Required. One card per line      |
| `format`  | `csv` or `text` (default `text`) |
| `title`   | Defaults to `"Imported set"`     |

**Text formats:** `term,definition`, tab-separated, `term - definition`, or `term|definition`. Quoted CSV (`"term","definition"`) is supported. Empty lines and `#` comments are skipped.

**Response** (201) — same as create set. **400** if no cards could be parsed.

---

### Get set

```http
GET /sets/:id
```

Auth is optional. Owners can always read; `public` sets can be read without a token. Other visibilities return **403**. Soft-deleted sets return **404**.

When authenticated, each card includes `starred`.

**Response** (200)

```json
{
  "set": {
    "id": "set_abc123",
    "ownerId": "usr_abc123",
    "title": "French verbs",
    "visibility": "private",
    "editableBy": "owner",
    "tags": ["french"],
    "cardCount": 2,
    "createdAt": 1734600000000,
    "updatedAt": 1734600000000,
    "cards": [
      {
        "id": "crd_abc123",
        "setId": "set_abc123",
        "position": 0,
        "term": { "text": "être" },
        "definition": { "text": "to be" },
        "starred": false,
        "createdAt": 1734600000000,
        "updatedAt": 1734600000000
      }
    ]
  }
}
```

---

### Update set

```http
PATCH /sets/:id
PUT /sets/:id
```

Owner only. All body fields are optional.

**Body**

```json
{
  "title": "French verbs (updated)",
  "description": null,
  "visibility": "public",
  "tags": ["french", "a1"],
  "cards": [{ "term": "aller", "definition": "to go" }],
  "replaceCards": false
}
```

- `PATCH`: if `cards` is sent, existing cards with an `id` are updated; cards without a matching id are appended. Other cards are kept.
- `PUT`: if `cards` is sent, the set’s cards are replaced. Same as `replaceCards: true`.

**Response** (200) — `{ "set": { ...set, "cards": [...] } }`

---

### Delete set

```http
DELETE /sets/:id
```

Soft-deletes the set (`deletedAt`). Cards are kept in the database.

**Response** (200)

```json
{ "id": "set_abc123", "deleted": true }
```

---

### Set progress

```http
GET /sets/:id/progress
```

Counts cards per spaced-repetition level (0–4), how many are due, and each card’s level.

Levels: `0` new / lapsed, `1` learning (1-day interval), `2` young (&lt; 7 days), `3` mature (&lt; 21 days), `4` mastered.

**Response** (200)

```json
{
  "progress": {
    "setId": "set_abc123",
    "total": 12,
    "dueCount": 4,
    "newCount": 3,
    "countsByLevel": { "0": 3, "1": 4, "2": 2, "3": 2, "4": 1 },
    "cards": [
      {
        "cardId": "crd_abc123",
        "level": 1,
        "due": true,
        "dueAt": 1734600000000,
        "reviewCount": 2,
        "lapseCount": 0,
        "intervalDays": 1
      }
    ]
  }
}
```

---

## Cards

### Add card

```http
POST /sets/:setId/cards
```

**Body**

```json
{
  "term": "faire",
  "definition": "to do / to make",
  "hint": "irregular",
  "notes": "je fais",
  "position": 3
}
```

`position` defaults to the end of the set. Updates `cardCount`.

**Response** (201) — `{ "card": { ... } }`

---

### Update card

```http
PATCH /sets/:setId/cards/:cardId
```

**Body** (all optional)

```json
{
  "term": "faire",
  "definition": "to do",
  "hint": null,
  "notes": "je fais",
  "position": 0,
  "starred": true
}
```

`starred` is per-user (`starred_cards`), not a field on the card itself.

**Response** (200) — `{ "card": { ..., "starred": true } }`

---

### Delete card

```http
DELETE /sets/:setId/cards/:cardId
```

**Response** (200)

```json
{ "id": "crd_abc123", "deleted": true }
```

---

## Folders

### List folders

```http
GET /folders
```

**Response** (200)

```json
{
  "folders": [
    {
      "id": "fld_abc123",
      "ownerId": "usr_abc123",
      "name": "AP French",
      "description": "Exam prep",
      "setCount": 3,
      "createdAt": 1734600000000,
      "updatedAt": 1734600000000
    }
  ]
}
```

---

### Create folder

```http
POST /folders
```

```json
{ "name": "AP French", "description": "Exam prep" }
```

**Response** (201) — `{ "folder": { ..., "setCount": 0 } }`

---

### Get folder

```http
GET /folders/:id
```

Includes associated study sets (order is folder position).

**Response** (200)

```json
{
  "folder": {
    "id": "fld_abc123",
    "ownerId": "usr_abc123",
    "name": "AP French",
    "setCount": 1,
    "createdAt": 1734600000000,
    "updatedAt": 1734600000000,
    "sets": [
      {
        "id": "set_abc123",
        "title": "French verbs",
        "cardCount": 12,
        "position": 0,
        "addedAt": 1734600000000
      }
    ]
  }
}
```

---

### Update folder

```http
PATCH /folders/:id
```

```json
{ "name": "AP French 2026", "description": null }
```

**Response** (200) — folder with nested `sets`.

---

### Delete folder

```http
DELETE /folders/:id
```

Deletes the folder and folder–set links. Study sets are not deleted.

**Response** (200)

```json
{ "id": "fld_abc123", "deleted": true }
```

---

### Add set to folder

```http
POST /folders/:id/sets
```

```json
{ "setId": "set_abc123" }
```

The set must exist and be readable by the user. **409** if it is already in the folder.

**Response** (200) — folder with nested `sets`.

---

### Remove set from folder

```http
DELETE /folders/:id/sets/:setId
```

**Response** (200)

```json
{ "folderId": "fld_abc123", "setId": "set_abc123", "deleted": true }
```

---

## Study

Spaced repetition stores `difficulty` (easiness × 100), `intervalDays`, `dueAt`, `reviewCount`, and `lapseCount` on `card_progress`. A row is created on the first answer.

### Learn state

```http
GET /study/:setId/learn
```

**Response** (200)

```json
{
  "learn": {
    "setId": "set_abc123",
    "mastered": [],
    "stillLearning": [
      {
        "id": "crd_abc123",
        "term": { "text": "être" },
        "definition": { "text": "to be" }
      }
    ],
    "dueCount": 1,
    "newCount": 1,
    "total": 12
  }
}
```

Mastered = level ≥ 3 (interval ≥ 7 days).

---

### Record learn answer

```http
POST /study/:setId/learn/answer
```

```json
{
  "cardId": "crd_abc123",
  "correct": true,
  "responseMs": 1820,
  "sessionId": "ssn_abc123"
}
```

`responseMs` defaults to `0`. If `sessionId` is omitted, a new `learn` session is created.

**Response** (200)

```json
{
  "sessionId": "ssn_abc123",
  "setId": "set_abc123",
  "results": [
    {
      "cardId": "crd_abc123",
      "correct": true,
      "levelAfter": 1,
      "intervalAfterDays": 1,
      "dueAt": 1734686400000
    }
  ]
}
```

---

### Reset learn progress

```http
POST /study/:setId/learn/reset
```

Deletes this user’s `card_progress` rows for the set. Review logs are kept.

**Response** (200)

```json
{ "setId": "set_abc123", "reset": true }
```

---

### Submit test

```http
POST /study/:setId/test/submit
```

```json
{
  "answers": [
    { "cardId": "crd_abc123", "given": "to be", "promptSide": "term" }
  ],
  "sessionId": "ssn_optional"
}
```

`promptSide` is `term` (default) or `definition`. Grading is case-insensitive trimmed equality against the opposite side. Saves a `test` study session.

**Response** (200)

```json
{
  "sessionId": "ssn_abc123",
  "setId": "set_abc123",
  "total": 1,
  "correctCount": 1,
  "incorrectCount": 0,
  "scorePercent": 100,
  "mistakes": [],
  "answers": [
    {
      "cardId": "crd_abc123",
      "correct": true,
      "given": "to be",
      "expected": "to be"
    }
  ],
  "submittedAt": 1734600000000
}
```

---

### Test history

```http
GET /study/:setId/test/history
```

**Response** (200)

```json
{
  "history": [
    {
      "id": "ssn_abc123",
      "setId": "set_abc123",
      "startedAt": 1734600000000,
      "endedAt": 1734600300000,
      "cardsSeen": 10,
      "correctCount": 8,
      "scorePercent": 80
    }
  ]
}
```

---

### Submit match score

```http
POST /study/:setId/match/score
```

```json
{ "timeSeconds": 18.4, "cardsMatched": 12 }
```

Stored as a `match` session (`startedAt` = now − duration).

**Response** (200)

```json
{
  "sessionId": "ssn_abc123",
  "setId": "set_abc123",
  "timeSeconds": 18.4,
  "submittedAt": 1734600000000
}
```

---

### Match leaderboard

```http
GET /study/:setId/match/leaderboard
```

**Response** (200)

```json
{
  "leaderboard": {
    "setId": "set_abc123",
    "personalBest": {
      "sessionId": "ssn_abc123",
      "userId": "usr_abc123",
      "timeSeconds": 18.4,
      "completedAt": 1734600000000
    },
    "topTimes": []
  }
}
```

`topTimes` is the best time per user (up to 10). `personalBest` is `null` if the user has no scores.

---

### Study queue

```http
GET /study/queue?setId={setId}&limit=20
```

Due cards first (most overdue first), then new cards. `limit` defaults to 20 (max 100).

**Response** (200)

```json
{
  "queue": {
    "setId": "set_abc123",
    "limit": 20,
    "dueCount": 4,
    "newCount": 3,
    "cards": [
      {
        "id": "crd_abc123",
        "term": { "text": "être" },
        "definition": { "text": "to be" },
        "due": true,
        "dueAt": 1734500000000,
        "level": 1,
        "new": false
      }
    ]
  }
}
```

---

### Submit answers (batch)

```http
POST /study/answers
```

```json
{
  "setId": "set_abc123",
  "sessionId": "ssn_optional",
  "answers": [
    { "cardId": "crd_abc123", "correct": true, "responseMs": 1200 },
    { "cardId": "crd_def456", "correct": false, "responseMs": 4000 }
  ]
}
```

Same SRS update as learn-answer, for one or many cards.

**Response** (200) — same shape as record learn answer.

---

## Library & home feed

### Recents

```http
GET /me/recents
```

Recently studied, reviewed, or updated sets, newest activity first.

**Response** (200)

```json
{
  "recents": [
    {
      "id": "set_abc123",
      "title": "French verbs",
      "cardCount": 12,
      "lastActivityAt": 1734600000000
    }
  ]
}
```

---

### Stats

```http
GET /me/stats
```

`cardsStudiedToday` and `currentStreak` use the user’s `timeZone`. Streak is consecutive days with at least one review log; if nothing was studied today, yesterday still counts.

**Response** (200)

```json
{
  "stats": {
    "cardsStudiedToday": 14,
    "dailyGoalCards": 20,
    "currentStreak": 5,
    "totalSets": 8,
    "totalCardsStudied": 240
  }
}
```

---

### Get User Settings

```http
GET /me/settings
```

Retrieve the current user's settings.

**Response** (200)

```json
{
  "settings": {
    "dailyGoalCards": 20,
    "defaultStudyMode": "flashcards",
    "shuffleByDefault": true,
    "startWith": "term"
  }
}
```

**Error Response** (404)

```json
{
  "error": "User not found",
  "code": "NOT_FOUND"
}
```

---

### Update User Settings

```http
PATCH /me/settings
```

Update one or more user settings. All fields are optional - only provided fields will be updated.

**Request Body**

```json
{
  "dailyGoalCards": 30,
  "defaultStudyMode": "spaced",
  "shuffleByDefault": false,
  "startWith": "definition"
}
```

**Field Constraints:**

- `dailyGoalCards`: Integer between 1 and 1000
- `defaultStudyMode`: One of `"flashcards"`, `"learn"`, `"write"`, `"test"`, `"match"`, `"spaced"`
- `shuffleByDefault`: Boolean
- `startWith`: Either `"term"` or `"definition"`

**Response** (200)

```json
{
  "settings": {
    "dailyGoalCards": 30,
    "defaultStudyMode": "spaced",
    "shuffleByDefault": false,
    "startWith": "definition"
  }
}
```

**Error Response** (400 Bad Request)

```json
{
  "error": "Validation failed",
  "code": "VALIDATION_ERROR",
  "details": [
    {
      "field": "dailyGoalCards",
      "message": "Number must be greater than or equal to 1"
    }
  ]
}
```

**Error Response** (404)

```json
{
  "error": "User not found",
  "code": "NOT_FOUND"
}
```

---

## Card Progress & Tracking

### Get Progress Summary

```http
GET /progress/summary
```

Get overall progress statistics for the authenticated user across all sets.

**Response** (200)

```json
{
  "summary": {
    "totalCards": 150,
    "dueCards": 23,
    "masteredCards": 45,
    "learningCards": 82,
    "newCards": 0,
    "avgReviewCount": 5,
    "totalReviews": 750,
    "sets": [
      {
        "setId": "set_abc123",
        "cardCount": 50,
        "dueCount": 10,
        "masteredCount": 15
      }
    ]
  }
}
```

---

### Get Due Cards

```http
GET /progress/due?setId={setId}
```

Get all cards that are due for review. Optionally filter by set.

**Query Parameters:**

- `setId` (optional): Filter due cards by specific set ID

**Response** (200)

```json
{
  "dueCards": [
    {
      "cardId": "card_xyz789",
      "setId": "set_abc123",
      "dueAt": 1734600000000,
      "level": 2,
      "reviewCount": 5
    }
  ]
}
```

---

### Get Starred Cards

```http
GET /progress/starred?setId={setId}
```

Get all cards that the user has starred. Optionally filter by set.

**Query Parameters:**

- `setId` (optional): Filter starred cards by specific set ID

**Response** (200)

```json
{
  "starredCards": [
    {
      "cardId": "card_xyz789",
      "setId": "set_abc123",
      "starredAt": 1734600000000
    }
  ]
}
```

---

### Get Set Progress

```http
GET /progress/sets/:setId
```

Get progress for all cards in a specific set.

**Response** (200)

```json
{
  "progress": [
    {
      "cardId": "card_xyz789",
      "status": "learning",
      "level": 2,
      "difficulty": 250,
      "intervalDays": 6,
      "lastReview": 1734000000000,
      "dueAt": 1734600000000,
      "reviewCount": 5,
      "lapseCount": 1
    },
    {
      "cardId": "card_abc456",
      "status": "new",
      "level": 0,
      "reviewCount": 0,
      "lapseCount": 0
    },
    {
      "cardId": "card_def789",
      "status": "due",
      "level": 3,
      "difficulty": 280,
      "intervalDays": 14,
      "lastReview": 1733000000000,
      "dueAt": 1734500000000,
      "reviewCount": 12,
      "lapseCount": 2
    }
  ]
}
```

**Status Values:**

- `new`: Card has never been reviewed
- `learning`: Card is being learned (not yet due)
- `due`: Card is due for review

**Level Values:**

- `0`: New or failed (interval = 0 days)
- `1`: Just learned (interval = 1 day)
- `2`: Short-term (interval 2-6 days)
- `3`: Medium-term (interval 7-20 days)
- `4`: Mastered (interval 21+ days)

---

### Reset Set Progress

```http
DELETE /progress/sets/:setId
```

Reset all progress for cards in a specific set. This removes all spaced repetition data.

**Response** (200)

```json
{
  "setId": "set_abc123",
  "reset": true
}
```

---

### Get Card Progress

```http
GET /progress/cards/:cardId
```

Get progress for a specific card.

**Response** (200)

```json
{
  "progress": {
    "cardId": "card_xyz789",
    "setId": "set_abc123",
    "status": "learning",
    "level": 2,
    "difficulty": 250,
    "intervalDays": 6,
    "lastReview": 1734000000000,
    "dueAt": 1734600000000,
    "reviewCount": 5,
    "lapseCount": 1
  }
}
```

**Error Response** (404)

```json
{
  "error": "Card not found",
  "code": "NOT_FOUND"
}
```

---

### Get Card Review History

```http
GET /progress/cards/:cardId/history?limit={limit}
```

Get review history for a specific card, ordered by most recent first.

**Query Parameters:**

- `limit` (optional, default: 50): Maximum number of reviews to return

**Response** (200)

```json
{
  "history": [
    {
      "id": "log_abc123",
      "reviewedAt": 1734600000000,
      "correct": true,
      "responseMs": 2500,
      "levelAfter": 2,
      "intervalAfterDays": 6,
      "sessionId": "sess_xyz789"
    },
    {
      "id": "log_def456",
      "reviewedAt": 1734000000000,
      "correct": false,
      "responseMs": 5000,
      "levelAfter": 0,
      "intervalAfterDays": 0,
      "sessionId": "sess_xyz789"
    }
  ]
}
```

---

### Reset Card Progress

```http
DELETE /progress/cards/:cardId
```

Reset progress for a specific card. This removes all spaced repetition data for this card.

**Response** (200)

```json
{
  "cardId": "card_xyz789",
  "reset": true
}
```

**Error Response** (404)

```json
{
  "error": "Card not found",
  "code": "NOT_FOUND"
}
```

---

### Toggle Card Star

```http
POST /progress/cards/:cardId/star
```

Toggle star status for a card. If starred, it will be unstarred. If unstarred, it will be starred.

**Response** (200)

```json
{
  "cardId": "card_xyz789",
  "starred": true
}
```

**Error Response** (404)

```json
{
  "error": "Card not found",
  "code": "NOT_FOUND"
}
```

---

## Frontend Integration Example

### React/TypeScript Integration

```typescript
// 1. Start OAuth flow
const handleGoogleLogin = () => {
  window.location.href = "http://localhost:3000/api/auth/google";
};

const handleFacebookLogin = () => {
  window.location.href = "http://localhost:3000/api/auth/facebook";
};

// 2. Handle callback (on /auth/callback route)
const handleAuthCallback = () => {
  const params = new URLSearchParams(window.location.search);
  const token = params.get("token");
  const isNewUser = params.get("isNewUser") === "true";

  if (token) {
    // Store token
    localStorage.setItem("authToken", token);

    // Redirect based on whether user is new
    if (isNewUser) {
      navigate("/onboarding");
    } else {
      navigate("/dashboard");
    }
  }
};

// 3. Use token in API requests
const fetchUserProfile = async () => {
  const token = localStorage.getItem("authToken");

  const response = await fetch("http://localhost:3000/api/auth/me", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  if (!response.ok) {
    // Handle error (token expired, etc.)
    localStorage.removeItem("authToken");
    navigate("/login");
    return;
  }

  const data = await response.json();
  return data.user;
};

// 4. Logout
const handleLogout = async () => {
  const token = localStorage.getItem("authToken");

  await fetch("http://localhost:3000/api/auth/logout", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });

  localStorage.removeItem("authToken");
  navigate("/login");
};
```

---

## OAuth Setup Instructions

### Google OAuth Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing
3. Enable **Google+ API**
4. Go to **Credentials** → **Create Credentials** → **OAuth client ID**
5. Select **Web application**
6. Add authorized redirect URI:
   - Development: `http://localhost:3000/api/auth/google/callback`
   - Production: `https://yourdomain.com/api/auth/google/callback`
7. Copy **Client ID** and **Client Secret** to `.env` file

### Facebook OAuth Setup

1. Go to [Facebook Developers](https://developers.facebook.com/)
2. Create a new app or select existing
3. Add **Facebook Login** product
4. Go to **Settings** → **Basic**
5. Copy **App ID** and **App Secret** to `.env` file
6. Go to **Facebook Login** → **Settings**
7. Add **Valid OAuth Redirect URIs**:
   - Development: `http://localhost:3000/api/auth/facebook/callback`
   - Production: `https://yourdomain.com/api/auth/facebook/callback`

---

## Error Codes

| Code               | Status | Description                        |
| ------------------ | ------ | ---------------------------------- |
| `UNAUTHORIZED`     | 401    | Missing, invalid, or expired token |
| `FORBIDDEN`        | 403    | Authenticated but not allowed      |
| `NOT_FOUND`        | 404    | Resource not found                 |
| `VALIDATION_ERROR` | 400    | Request validation failed          |
| `CONFLICT`         | 409    | Resource already exists            |

---

## Token Information

- **Type**: JWT (JSON Web Token)
- **Expiration**: 7 days (configurable via `JWT_EXPIRES_IN` env var)
- **Storage**: Client-side (localStorage or httpOnly cookie recommended for production)
- **Refresh**: Not implemented (user must re-authenticate after expiration)

---

## Security Considerations

### Development

- Use `http://localhost` for testing
- Keep secrets in `.env` file (never commit)

### Production

- Always use HTTPS
- Use strong `JWT_SECRET` (min 32 characters)
- Consider implementing refresh tokens
- Add rate limiting to prevent abuse
- Implement CSRF protection for OAuth state parameter
- Use httpOnly cookies instead of localStorage for tokens
- Add token blacklist/revocation mechanism
