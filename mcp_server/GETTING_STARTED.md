# Getting Started with Studymate MCP Server

This guide will walk you through setting up and using the Studymate MCP server with Kiro AI.

## What is This?

The Studymate MCP server allows AI assistants (like Kiro) to interact with your Studymate flashcard application. Once configured, you can ask the AI to:

- Create and manage study sets
- Add and edit flashcards
- Import bulk vocabulary lists
- Track study progress
- Organize sets into folders
- Get study statistics

## Prerequisites

- Node.js installed (v18 or higher)
- Studymate API server running
- A valid JWT authentication token

## Step 1: Build the MCP Server

Open PowerShell in the `mcp_server` directory and run:

```powershell
# Using the setup script (recommended)
.\setup.ps1

# Or manually
npm install
npm run build
```

This will:
- Install dependencies (@modelcontextprotocol/sdk, node-fetch, zod)
- Compile TypeScript to JavaScript
- Create the executable in `dist/index.js`

## Step 2: Get Your Authentication Token

1. **Start the Studymate API:**
   ```powershell
   cd ..\api
   bun run dev
   ```

2. **Start the Studymate Client:**
   ```powershell
   cd ..\client
   bun run dev
   ```

3. **Login to the app:**
   - Open http://localhost:3000 in your browser
   - Click "Login with Google" or "Login with Facebook"
   - Complete the OAuth flow

4. **Extract your token:**
   - Open browser DevTools (F12)
   - Go to Console tab
   - Type: `localStorage.getItem('authToken')`
   - Copy the token value (long string starting with "eyJ...")

## Step 3: Configure MCP in Kiro

### Option A: Workspace Configuration

Create or edit `.kiro/settings/mcp.json` in your workspace:

```json
{
  "mcpServers": {
    "studymate": {
      "command": "node",
      "args": ["s:/projects/CA/Studymate/mcp_server/dist/index.js"],
      "env": {
        "STUDYMATE_API_URL": "http://localhost:3000/api",
        "STUDYMATE_AUTH_TOKEN": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.YOUR_TOKEN_HERE"
      },
      "disabled": false
    }
  }
}
```

### Option B: User Configuration (Global)

Edit `~/.kiro/settings/mcp.json` to make Studymate available in all workspaces:

```json
{
  "mcpServers": {
    "studymate": {
      "command": "node",
      "args": ["s:/projects/CA/Studymate/mcp_server/dist/index.js"],
      "env": {
        "STUDYMATE_API_URL": "http://localhost:3000/api",
        "STUDYMATE_AUTH_TOKEN": "YOUR_TOKEN_HERE"
      },
      "disabled": false
    }
  }
}
```

**Important:** Use absolute paths in the `args` array. Adjust the path if your project is in a different location.

## Step 4: Connect the Server

1. **In Kiro:** Open the Command Palette (Ctrl+Shift+P)
2. Search for "MCP" and select **"MCP: Reconnect All Servers"**
3. Or find the MCP Server view in the Kiro feature panel and click reconnect

You should see "studymate" listed with a green status indicator.

## Step 5: Test It Out!

Open a chat with Kiro and try these commands:

**List your study sets:**
```
Show me all my study sets
```

**Create a new set:**
```
Create a Spanish vocabulary study set called "Colors" with these cards:
- red / rojo
- blue / azul
- green / verde
- yellow / amarillo
```

**Import from text:**
```
Import this as a new French set:
bonjour,hello
merci,thank you
au revoir,goodbye
```

**Check progress:**
```
What's my study progress today?
```

## Troubleshooting

### "API Error (401): Unauthorized"

Your authentication token is invalid or expired. JWT tokens expire after 7 days.

**Solution:** Get a new token by logging into the web app again (Step 2).

### "Failed to fetch"

The API server is not running or not accessible.

**Solution:** 
- Check that the API is running: `cd api && bun run dev`
- Verify the API URL in your MCP config matches where the API is running
- Try accessing http://localhost:3000/api/auth/me in your browser

### "Unknown tool: list_study_sets"

The MCP server is not properly connected.

**Solution:**
- Check the MCP Server view in Kiro's feature panel
- Verify the server shows as connected (green indicator)
- Try reconnecting: Command Palette → "MCP: Reconnect All Servers"
- Check Kiro's output panel for error messages

### TypeScript compilation errors

**Solution:**
- Make sure you have TypeScript installed: `npm install -g typescript`
- Try cleaning and rebuilding: `Remove-Item dist -Recurse; npm run build`

### "Cannot find module '@modelcontextprotocol/sdk'"

Dependencies are not installed.

**Solution:** `npm install`

## Token Security

**Important Security Notes:**

- JWT tokens provide full access to your Studymate account
- Never commit tokens to version control
- Tokens are stored in plain text in the MCP config
- Consider this when using on shared machines
- Tokens expire after 7 days for security

**Production Recommendation:**

For production use, consider implementing:
- Refresh tokens
- Token storage in OS keychain
- Token rotation
- More granular API permissions

## What's Next?

- Read [USAGE.md](./USAGE.md) for detailed examples
- Check [README.md](./README.md) for full tool reference
- Explore the API endpoints in [../api/endpoints.md](../api/endpoints.md)

## Common Workflows

### Creating Study Material

```
Create a study set for my biology exam with these terms:
- mitochondria / powerhouse of the cell
- nucleus / contains DNA
- ribosome / protein synthesis
```

### Organizing Content

```
1. Create a folder called "Spanish 101"
2. Add my "Colors" and "Numbers" sets to that folder
```

### Study Session

```
1. What cards are due for study in my French set?
2. Show me the first 10 cards
3. Record that I got card_abc123 correct
```

### Bulk Import

```
Import this vocabulary list as "Medical Terms":
hypertension,high blood pressure
tachycardia,rapid heart rate
dyspnea,shortness of breath
```

## Need Help?

- Check the [troubleshooting section](#troubleshooting) above
- Review [USAGE.md](./USAGE.md) for more examples
- Check Kiro's output panel for detailed error messages
- Ensure your API server is running and accessible
