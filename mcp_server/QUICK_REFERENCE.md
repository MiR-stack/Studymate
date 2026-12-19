# Studymate MCP Server - Quick Reference

## Setup Commands

```powershell
# Initial setup
cd mcp_server
.\setup.ps1

# Manual setup
npm install
npm run build

# Development (watch mode)
npm run dev
```

## Configuration

**Location:** `.kiro/settings/mcp.json` (workspace) or `~/.kiro/settings/mcp.json` (user)

```json
{
  "mcpServers": {
    "studymate": {
      "command": "node",
      "args": ["s:/projects/CA/Studymate/mcp_server/dist/index.js"],
      "env": {
        "STUDYMATE_API_URL": "http://localhost:3000/api",
        "STUDYMATE_AUTH_TOKEN": "YOUR_TOKEN_HERE"
      }
    }
  }
}
```

## Get Auth Token

```javascript
// In browser console after logging in
localStorage.getItem('authToken')
```

## Natural Language Examples

### Study Sets

| What you say | What it does |
|--------------|--------------|
| "Show me all my study sets" | Lists all sets |
| "Find my French sets" | Filters by search term |
| "Create a Spanish set called 'Colors'" | Creates new set |
| "Make set_abc123 public" | Updates visibility |
| "Delete set_abc123" | Soft deletes set |

### Importing

| What you say | What it does |
|--------------|--------------|
| "Import this as French verbs: être,to be..." | Creates set from text |
| "Import this CSV..." | Creates from CSV format |

### Cards

| What you say | What it does |
|--------------|--------------|
| "Add 'cat / gato' to set_abc123" | Adds single card |
| "Update card_xyz with hint 'animal'" | Updates card |
| "Remove card_xyz from set_abc" | Deletes card |

### Study & Progress

| What you say | What it does |
|--------------|--------------|
| "Show progress for set_abc123" | Gets SRS progress |
| "What cards are due in my French set?" | Gets study queue |
| "I got card_xyz correct" | Records answer |
| "Show my study stats" | Gets user statistics |

### Organization

| What you say | What it does |
|--------------|--------------|
| "Create a folder 'Spanish 101'" | Creates folder |
| "List my folders" | Lists all folders |
| "Add set_abc to folder_def" | Links set to folder |

## Available Tools (18 total)

### Study Sets (6)
- `list_study_sets` - List with filters
- `get_study_set` - Get one set + cards
- `create_study_set` - Create new set
- `update_study_set` - Modify set
- `delete_study_set` - Soft delete
- `import_study_set` - Import from text/CSV

### Cards (3)
- `add_card` - Add single card
- `update_card` - Modify card
- `delete_card` - Remove card

### Folders (4)
- `list_folders` - List all folders
- `get_folder` - Get folder + sets
- `create_folder` - Create new folder
- `add_set_to_folder` - Link set to folder

### Study & Progress (5)
- `get_set_progress` - SRS progress
- `get_study_queue` - Due/new cards
- `record_study_answer` - Log answer
- `get_user_stats` - User statistics
- `get_recent_sets` - Recent activity

## Import Formats

**Supported separators:**
- Comma: `term,definition`
- Dash: `term - definition`
- Pipe: `term|definition`
- Tab: `term    definition`
- CSV: `"term","definition"`

**Example:**
```
être,to be
avoir,to have
faire,to do
```

## Study Progress Levels

| Level | Name | Interval |
|-------|------|----------|
| 0 | New/Lapsed | First review |
| 1 | Learning | 1 day |
| 2 | Young | < 7 days |
| 3 | Mature | < 21 days |
| 4 | Mastered | ≥ 21 days |

## Common Parameters

### Create Study Set
- `title` ✓ required
- `description`
- `termLanguage` (e.g., "en", "fr", "es")
- `definitionLanguage`
- `visibility` ("private" | "password" | "class" | "public")
- `tags` (array of strings)
- `cards` (array of card objects)

### Add Card
- `setId` ✓ required
- `term` ✓ required
- `definition` ✓ required
- `hint`
- `notes`
- `position`

### Record Answer
- `setId` ✓ required
- `cardId` ✓ required
- `correct` ✓ required (boolean)
- `responseMs` (time in milliseconds)
- `sessionId` (to continue session)

## Troubleshooting Quick Fix

| Error | Quick Fix |
|-------|-----------|
| 401 Unauthorized | Get new auth token |
| Failed to fetch | Start API server |
| Unknown tool | Reconnect MCP server |
| Cannot find module | Run `npm install` |

## Files Overview

| File | Purpose |
|------|---------|
| `src/index.ts` | Main server code |
| `dist/index.js` | Compiled server (generated) |
| `README.md` | Full documentation |
| `GETTING_STARTED.md` | Setup walkthrough |
| `USAGE.md` | Detailed examples |
| `QUICK_REFERENCE.md` | This file |
| `package.json` | Dependencies & scripts |
| `tsconfig.json` | TypeScript config |
| `setup.ps1` | Setup script |
| `.env.example` | Config template |

## Resources (MCP)

Browse as resources in Kiro:
- `studymate://sets/{setId}` - Study set data
- `studymate://folders/{folderId}` - Folder data

## Development

```powershell
# Watch mode
npm run dev

# Manual build
npm run build

# Check types
tsc --noEmit
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `STUDYMATE_API_URL` | `http://localhost:3000/api` | API base URL |
| `STUDYMATE_AUTH_TOKEN` | (none) | JWT token |

## Token Lifespan

- **Expiration:** 7 days after login
- **Refresh:** Log in again via web app
- **Security:** Store securely, never commit

## Links

- API Endpoints: `../api/endpoints.md`
- Database Schema: `../api/src/db/schema.ts`
- Client App: `../client`
- API Server: `../api`
