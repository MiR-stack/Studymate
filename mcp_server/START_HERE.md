# 👋 START HERE

Welcome to the Studymate MCP Server!

## What is this?

This MCP server lets you use natural language in Kiro AI to manage your Studymate flashcards. Instead of clicking through the UI, you can say things like:

- "Create a Spanish study set with these words..."
- "Show me what's due for study today"
- "Import this vocabulary list as a new set"

## 🚀 Quick Start (5 minutes)

### 1️⃣ Build the Server
Open PowerShell in this folder and run:
```powershell
.\setup.ps1
```

### 2️⃣ Get Your Auth Token
1. Start the API: `cd ..\api` then `bun run dev`
2. Start the client: `cd ..\client` then `bun run dev`
3. Open http://localhost:3000 and log in
4. Open browser DevTools (F12) → Console
5. Type: `localStorage.getItem('authToken')`
6. Copy the token (starts with "eyJ...")

### 3️⃣ Configure Kiro
Create or edit `.kiro/settings/mcp.json` in your workspace:

```json
{
  "mcpServers": {
    "studymate": {
      "command": "node",
      "args": ["s:/projects/CA/Studymate/mcp_server/dist/index.js"],
      "env": {
        "STUDYMATE_API_URL": "http://localhost:3000/api",
        "STUDYMATE_AUTH_TOKEN": "PASTE_YOUR_TOKEN_HERE"
      },
      "disabled": false
    }
  }
}
```

### 4️⃣ Connect in Kiro
- Open Command Palette (Ctrl+Shift+P)
- Search "MCP: Reconnect All Servers"
- Look for green "studymate" status

### 5️⃣ Test It!
In Kiro chat, try:
```
Show me all my study sets
```

## ✅ Success!

If you see your study sets, you're all set up! 🎉

## 📚 Next Steps

- **Learn more:** Read [GETTING_STARTED.md](./GETTING_STARTED.md)
- **See examples:** Check [USAGE.md](./USAGE.md)
- **Quick reference:** Use [QUICK_REFERENCE.md](./QUICK_REFERENCE.md)
- **All docs:** See [INDEX.md](./INDEX.md)

## ❓ Troubleshooting

**"API Error (401)"**
→ Your token expired. Get a new one (Step 2)

**"Failed to fetch"**
→ Make sure the API is running: `cd ..\api && bun run dev`

**"Unknown tool"**
→ Reconnect the MCP server in Kiro

**More help:** See [GETTING_STARTED.md](./GETTING_STARTED.md#troubleshooting)

## 💡 What Can I Do?

**Create content:**
- Create study sets
- Add flashcards
- Import vocabulary lists

**Study:**
- Get study queue (what's due)
- Record your answers
- Track progress and streaks

**Organize:**
- Create folders
- Group sets together
- Tag and filter content

**More examples:** [USAGE.md](./USAGE.md)

---

**Need detailed help?** → [GETTING_STARTED.md](./GETTING_STARTED.md)
**Quick command lookup?** → [QUICK_REFERENCE.md](./QUICK_REFERENCE.md)
**Find documentation?** → [INDEX.md](./INDEX.md)
