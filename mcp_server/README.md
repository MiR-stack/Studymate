# Studymate MCP Server

A Model Context Protocol (MCP) server for the Studymate flashcard study application. This server provides tools to interact with study sets, cards, folders, and user progress through the Studymate API.

## Quick Setup

```bash
# Run the setup script
.\setup.ps1

# Or manually:
npm install
npm run build
```

## Features

### Tools

- **Study Set Management**
  - `list_study_sets` - List all study sets with filtering and sorting
  - `get_study_set` - Get a specific set with all its cards
  - `create_study_set` - Create a new study set
  - `update_study_set` - Update an existing set
  - `delete_study_set` - Soft delete a set
  - `import_study_set` - Import cards from text/CSV

- **Card Management**
  - `add_card` - Add a card to a study set
  - `update_card` - Update card content
  - `delete_card` - Remove a card

- **Folder Organization**
  - `list_folders` - List all folders
  - `get_folder` - Get folder with its sets
  - `create_folder` - Create a new folder
  - `add_set_to_folder` - Add a set to a folder

- **Study & Progress**
  - `get_set_progress` - Get spaced repetition progress
  - `get_study_queue` - Get due and new cards for study
  - `record_study_answer` - Record study answers for SRS algorithm
  - `get_user_stats` - Get user statistics and streak
  - `get_recent_sets` - Get recently studied sets

- **User Management**
  - `get_current_user` - Get authenticated user profile

### Resources

Browse study sets and folders as MCP resources:

- `studymate://sets/{setId}` - Access study set data
- `studymate://folders/{folderId}` - Access folder data

## Installation

1. Install dependencies:

```bash
cd mcp_server
npm install
```

2. Build the server:

```bash
npm run build
```

## Configuration

The server uses environment variables for configuration:

- `STUDYMATE_API_URL` - Base URL for the Studymate API (default: `http://localhost:3000/api`)
- `STUDYMATE_AUTH_TOKEN` - JWT authentication token for API requests

### Setting up in Kiro

Add this configuration to your `.kiro/settings/mcp.json`:

```json
{
  "mcpServers": {
    "studymate": {
      "command": "node",
      "args": ["s:/projects/CA/Studymate/mcp_server/dist/index.js"],
      "env": {
        "STUDYMATE_API_URL": "http://localhost:3000/api",
        "STUDYMATE_AUTH_TOKEN": "your-jwt-token-here"
      },
      "disabled": false
    }
  }
}
```

### Getting an Auth Token

1. Start the Studymate API server:

```bash
cd ../api
bun run dev
```

2. Log in through the web UI (OAuth flow)
3. Extract the JWT token from your browser's localStorage or from the OAuth callback
4. Add it to the MCP server configuration

## Development

Watch mode for development:

```bash
npm run dev
```

## Usage Examples

Once configured in Kiro, you can use these tools in your AI conversations:

**Create a study set:**

```
Create a French vocabulary study set with 5 basic words
```

**Import from text:**

```
Import this vocabulary list as a new set:
hello,bonjour
goodbye,au revoir
thank you,merci
```

**Check progress:**

```
Show me the progress for set_abc123
```

**Get study queue:**

```
What cards are due for study in my French set?
```

## API Integration

This MCP server wraps the Studymate REST API documented in `../api/endpoints.md`. All tools respect the API's authentication and authorization rules.

### Authentication

Most endpoints require authentication via JWT Bearer token. The token is configured via environment variables and automatically included in requests.

Public study sets can be read without authentication using `get_study_set`.

### Spaced Repetition

The server integrates with Studymate's spaced repetition system (SRS):

- Cards progress through levels 0-4 based on performance
- Due dates are calculated automatically
- Review history is tracked for statistics

## Project Structure

```
mcp_server/
├── src/
│   └── index.ts       # Main server implementation
├── dist/              # Compiled JavaScript (generated)
├── package.json
├── tsconfig.json
└── README.md
```

## License

MIT
