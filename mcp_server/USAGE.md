# Studymate MCP Server Usage Guide

## Quick Start

### 1. Install and Build

```bash
cd mcp_server
npm install
npm run build
```

### 2. Configure in Kiro

Add to `.kiro/settings/mcp.json` in your workspace or user config:

```json
{
  "mcpServers": {
    "studymate": {
      "command": "node",
      "args": ["s:/projects/CA/Studymate/mcp_server/dist/index.js"],
      "env": {
        "STUDYMATE_API_URL": "http://localhost:3000/api",
        "STUDYMATE_AUTH_TOKEN": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
      },
      "disabled": false
    }
  }
}
```

### 3. Start Your API Server

```bash
cd ../api
bun run dev
```

### 4. Test in Kiro

Restart Kiro or reconnect the MCP server from the MCP Server view panel.

## Common Use Cases

### Creating Study Content

**Create a new study set:**
```
Create a Spanish vocabulary study set called "Basic Greetings" with these cards:
- hello / hola
- goodbye / adiós
- please / por favor
- thank you / gracias
```

**Import from bulk text:**
```
Import this as a new set titled "French Verbs":
être,to be
avoir,to have
faire,to do
aller,to go
```

### Managing Study Sets

**List all sets:**
```
Show me all my study sets
```

**Find specific sets:**
```
Find all my French study sets
```

**Update a set:**
```
Update set_abc123 to make it public and add the tag "beginner"
```

### Working with Cards

**Add cards:**
```
Add these cards to set_abc123:
- cat / gato
- dog / perro
```

**Update a card:**
```
Update card_xyz789 in set_abc123 to add a hint: "commonly used pet"
```

### Study and Progress

**Check what's due:**
```
What cards are due for study in set_abc123?
```

**View progress:**
```
Show my progress on the French Verbs set
```

**Get statistics:**
```
What are my study stats today?
```

### Organization

**Create folders:**
```
Create a folder called "Spanish Course" for organizing my Spanish study sets
```

**Organize sets:**
```
Add set_abc123 to folder_def456
```

## Tool Reference

### Study Set Tools

#### list_study_sets
List all your study sets with optional filtering.

**Parameters:**
- `search` (optional): Search term for title/description
- `sort` (optional): `updatedAt`, `createdAt`, `title`, or `cardCount`
- `tag` (optional): Filter by exact tag

**Example:**
```json
{
  "search": "french",
  "sort": "updatedAt",
  "tag": "verbs"
}
```

#### get_study_set
Get a specific study set with all cards.

**Parameters:**
- `setId` (required): The set ID

#### create_study_set
Create a new study set.

**Parameters:**
- `title` (required): Set title
- `description` (optional): Description
- `termLanguage` (optional): e.g., "en", "fr", "es"
- `definitionLanguage` (optional)
- `visibility` (optional): `private`, `password`, `class`, or `public`
- `tags` (optional): Array of tag strings
- `cards` (optional): Array of card objects with `term` and `definition`

**Example:**
```json
{
  "title": "Spanish Basics",
  "description": "Essential Spanish vocabulary",
  "termLanguage": "es",
  "definitionLanguage": "en",
  "visibility": "private",
  "tags": ["spanish", "beginner"],
  "cards": [
    {"term": "hola", "definition": "hello"},
    {"term": "adiós", "definition": "goodbye"}
  ]
}
```

#### import_study_set
Import cards from text or CSV.

**Parameters:**
- `content` (required): Card data, one per line
- `title` (optional): Set title (defaults to "Imported set")
- `description` (optional)
- `format` (optional): `text` or `csv`

**Supported formats:**
- `term,definition`
- `term - definition`
- `term|definition`
- Tab-separated: `term    definition`
- CSV with quotes: `"term","definition"`

**Example:**
```json
{
  "title": "Imported Vocab",
  "format": "csv",
  "content": "être,to be\navoir,to have\nfaire,to do"
}
```

### Card Tools

#### add_card
Add a single card to a set.

**Parameters:**
- `setId` (required)
- `term` (required): Term text
- `definition` (required): Definition text
- `hint` (optional)
- `notes` (optional)
- `position` (optional): Position in set

#### update_card
Update an existing card.

**Parameters:**
- `setId` (required)
- `cardId` (required)
- `term` (optional)
- `definition` (optional)
- `hint` (optional)
- `notes` (optional)
- `starred` (optional): Boolean
- `position` (optional)

### Study & Progress Tools

#### get_set_progress
Get spaced repetition progress for a set.

**Parameters:**
- `setId` (required)

**Returns:**
- Total cards
- Due count
- New count
- Cards by level (0-4)
- Individual card progress

#### get_study_queue
Get cards that are due or new for study.

**Parameters:**
- `setId` (required)
- `limit` (optional): Max cards (default 20, max 100)

#### record_study_answer
Record an answer for spaced repetition tracking.

**Parameters:**
- `setId` (required)
- `cardId` (required)
- `correct` (required): Boolean
- `responseMs` (optional): Response time in milliseconds
- `sessionId` (optional): Continue existing session

**Example:**
```json
{
  "setId": "set_abc123",
  "cardId": "crd_xyz789",
  "correct": true,
  "responseMs": 1500
}
```

#### get_user_stats
Get user statistics.

**Returns:**
- Cards studied today
- Daily goal
- Current streak
- Total sets
- Total cards studied

#### get_recent_sets
Get recently studied or updated sets.

### Folder Tools

#### list_folders
List all folders.

#### get_folder
Get folder with its study sets.

**Parameters:**
- `folderId` (required)

#### create_folder
Create a new folder.

**Parameters:**
- `name` (required)
- `description` (optional)

#### add_set_to_folder
Add a study set to a folder.

**Parameters:**
- `folderId` (required)
- `setId` (required)

### User Tools

#### get_current_user
Get the authenticated user's profile and settings.

## Tips

1. **Authentication**: Make sure your API server is running and your auth token is valid
2. **IDs**: Set and card IDs are returned from creation/list operations
3. **Spaced Repetition**: Cards progress through levels 0-4 automatically based on answers
4. **Public Sets**: Can be read without authentication using `get_study_set`
5. **Batch Operations**: For multiple cards, use `create_study_set` with cards array or `import_study_set`

## Troubleshooting

**"API Error (401)"**: Your auth token is invalid or expired. Get a new token by logging into the app.

**"Failed to fetch"**: Check that your API server is running on the configured URL.

**"Unknown tool"**: Make sure the MCP server is properly connected in Kiro.

**Token expired**: JWT tokens expire after 7 days. Re-authenticate through the web app to get a new token.
