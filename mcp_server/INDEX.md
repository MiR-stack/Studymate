# Studymate MCP Server Documentation Index

Welcome to the Studymate MCP Server! This index will help you find the right documentation for your needs.

## 🚀 I'm New Here

**Start here:** [GETTING_STARTED.md](./GETTING_STARTED.md)

This comprehensive guide walks you through:
- What the MCP server does
- Prerequisites and setup
- Getting your authentication token
- Configuring in Kiro
- Testing your first commands
- Troubleshooting common issues

**Time required:** 10-15 minutes

## 📖 Documentation Overview

### For Quick Setup

| Document | Purpose | Time |
|----------|---------|------|
| [GETTING_STARTED.md](./GETTING_STARTED.md) | Complete setup walkthrough | 15 min |
| [setup.ps1](./setup.ps1) | Automated setup script | 2 min |
| [QUICK_REFERENCE.md](./QUICK_REFERENCE.md) | Cheat sheet for all commands | 5 min |

### For Daily Use

| Document | Purpose | Use When |
|----------|---------|----------|
| [USAGE.md](./USAGE.md) | Detailed examples and use cases | Learning features |
| [QUICK_REFERENCE.md](./QUICK_REFERENCE.md) | Quick command lookup | Need a reminder |
| [README.md](./README.md) | Technical reference | Understanding internals |

### For Configuration

| File | Purpose |
|------|---------|
| [.env.example](./.env.example) | Environment variable template |
| [kiro-mcp-config.example.json](./kiro-mcp-config.example.json) | Kiro MCP config template |

## 📚 What's In Each Document?

### [GETTING_STARTED.md](./GETTING_STARTED.md)
Complete beginner's guide covering:
- Prerequisites check
- Building the server
- Getting auth tokens
- Kiro configuration
- First test commands
- Troubleshooting

**Perfect for:** First-time setup

### [README.md](./README.md)
Technical documentation with:
- Feature overview
- Tool catalog (all 18 tools)
- Resource browsing
- Installation steps
- API integration details
- Project structure

**Perfect for:** Understanding what's available

### [USAGE.md](./USAGE.md)
Practical guide covering:
- Common use cases
- Detailed tool reference
- Parameter examples
- Tips and best practices
- Real-world workflows

**Perfect for:** Learning how to use each feature

### [QUICK_REFERENCE.md](./QUICK_REFERENCE.md)
One-page cheat sheet with:
- Setup commands
- Natural language examples
- All 18 tools listed
- Import formats
- Common parameters
- Troubleshooting quick fixes

**Perfect for:** Daily reference

## 🎯 Find What You Need

### I Want To...

**...set up the server for the first time**
→ [GETTING_STARTED.md](./GETTING_STARTED.md)

**...see what tools are available**
→ [README.md](./README.md) (Features section)

**...learn how to create study sets**
→ [USAGE.md](./USAGE.md) (Study Set Tools)

**...import vocabulary lists**
→ [USAGE.md](./USAGE.md) (import_study_set)

**...understand spaced repetition**
→ [USAGE.md](./USAGE.md) (Study & Progress Tools)

**...organize my content**
→ [USAGE.md](./USAGE.md) (Folder Tools)

**...fix an error**
→ [GETTING_STARTED.md](./GETTING_STARTED.md) (Troubleshooting)

**...quickly look up a command**
→ [QUICK_REFERENCE.md](./QUICK_REFERENCE.md)

**...understand the API**
→ [../api/endpoints.md](../api/endpoints.md)

## 🛠️ Quick Start Path

1. **Install** → Run `.\setup.ps1`
2. **Configure** → Copy example from [kiro-mcp-config.example.json](./kiro-mcp-config.example.json)
3. **Get Token** → Follow [GETTING_STARTED.md](./GETTING_STARTED.md) Step 2
4. **Connect** → Reconnect MCP servers in Kiro
5. **Test** → Try "Show me all my study sets"
6. **Learn** → Browse [USAGE.md](./USAGE.md) for examples

## 📦 What's Included

### Source Files
- `src/index.ts` - Main MCP server implementation
- `package.json` - Dependencies and scripts
- `tsconfig.json` - TypeScript configuration

### Built Files (auto-generated)
- `dist/index.js` - Compiled server
- `dist/index.d.ts` - Type definitions

### Configuration
- `.env.example` - Environment template
- `kiro-mcp-config.example.json` - Kiro config template
- `.gitignore` - Git exclusions
- `.npmignore` - NPM exclusions

### Scripts
- `setup.ps1` - Automated setup for Windows

### Documentation
- `README.md` - Main technical reference
- `GETTING_STARTED.md` - Setup walkthrough
- `USAGE.md` - Detailed usage guide
- `QUICK_REFERENCE.md` - Command cheat sheet
- `INDEX.md` - This file

## 🔗 External Resources

- **API Documentation:** [../api/endpoints.md](../api/endpoints.md)
- **Database Schema:** [../api/src/db/schema.ts](../api/src/db/schema.ts)
- **MCP Specification:** [Model Context Protocol](https://modelcontextprotocol.io/)
- **Kiro IDE:** Configure via `.kiro/settings/mcp.json`

## 📋 Feature Summary

### 18 Available Tools

**Study Sets (6):** list, get, create, update, delete, import
**Cards (3):** add, update, delete
**Folders (4):** list, get, create, add set
**Study (5):** progress, queue, record answer, stats, recents

### Resource Browsing

- Browse sets: `studymate://sets/{id}`
- Browse folders: `studymate://folders/{id}`

## 💡 Tips

- Keep your auth token secure
- Tokens expire after 7 days
- API must be running for the server to work
- Use natural language in Kiro - no need to know tool names
- Check [QUICK_REFERENCE.md](./QUICK_REFERENCE.md) for syntax

## 🐛 Troubleshooting

For detailed troubleshooting, see:
- [GETTING_STARTED.md](./GETTING_STARTED.md#troubleshooting)
- [QUICK_REFERENCE.md](./QUICK_REFERENCE.md#troubleshooting-quick-fix)

**Quick fixes:**
- **401 Error?** Get new auth token
- **Connection Error?** Start API server
- **Unknown Tool?** Reconnect MCP server

## 🤝 Contributing

This is a local project. To modify:
1. Edit `src/index.ts`
2. Run `npm run build`
3. Reconnect MCP server in Kiro

## 📈 Next Steps

After setup:
1. Try the natural language examples in [USAGE.md](./USAGE.md)
2. Create your first study set
3. Import some vocabulary
4. Check your progress
5. Explore folder organization

---

**Need Help?** Start with [GETTING_STARTED.md](./GETTING_STARTED.md) or check [QUICK_REFERENCE.md](./QUICK_REFERENCE.md) for common issues.
