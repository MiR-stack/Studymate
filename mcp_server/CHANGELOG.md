# Changelog

All notable changes to the Studymate MCP Server will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-12-19

### Added

#### Tools (18 total)
- **Study Set Management (6 tools)**
  - `list_study_sets` - List all study sets with filtering (search, sort, tag)
  - `get_study_set` - Get specific set with all cards
  - `create_study_set` - Create new study set with optional cards
  - `update_study_set` - Update existing study set metadata
  - `delete_study_set` - Soft delete a study set
  - `import_study_set` - Import cards from text/CSV formats

- **Card Management (3 tools)**
  - `add_card` - Add individual card to a set
  - `update_card` - Update card content and metadata
  - `delete_card` - Remove card from set

- **Folder Organization (4 tools)**
  - `list_folders` - List all user's folders
  - `get_folder` - Get folder with associated sets
  - `create_folder` - Create new folder
  - `add_set_to_folder` - Link study set to folder

- **Study & Progress (5 tools)**
  - `get_set_progress` - Get spaced repetition progress
  - `get_study_queue` - Get due and new cards for study session
  - `record_study_answer` - Record study answer for SRS algorithm
  - `get_user_stats` - Get user statistics and study streak
  - `get_recent_sets` - Get recently studied or updated sets

#### Resources
- Browse study sets as resources: `studymate://sets/{setId}`
- Browse folders as resources: `studymate://folders/{folderId}`

#### Features
- Full JWT Bearer authentication support
- Environment-based configuration (API URL, auth token)
- Comprehensive error handling with user-friendly messages
- Support for multiple import formats (CSV, various separators)
- Integration with spaced repetition system (5 levels, 0-4)
- Support for card multimedia (images, audio URLs)
- Tag-based filtering and organization
- Multiple visibility levels (private, password, class, public)

#### Documentation
- `README.md` - Technical reference and overview
- `GETTING_STARTED.md` - Complete setup walkthrough
- `USAGE.md` - Detailed usage guide with examples
- `QUICK_REFERENCE.md` - One-page command cheat sheet
- `INDEX.md` - Documentation navigation guide
- `CHANGELOG.md` - This file

#### Configuration
- `.env.example` - Environment variable template
- `kiro-mcp-config.example.json` - Kiro MCP configuration template
- `setup.ps1` - Automated Windows setup script

#### Development
- TypeScript source with full type safety
- Automated build pipeline (TypeScript → JavaScript)
- npm scripts for development and production
- Source maps for debugging

### Technical Details

#### Dependencies
- `@modelcontextprotocol/sdk` ^1.0.4 - MCP protocol implementation
- `node-fetch` ^3.3.2 - HTTP client for API requests
- `zod` ^3.23.8 - Schema validation

#### Dev Dependencies
- `@types/node` ^22.16.5 - Node.js type definitions
- `typescript` ^5.8.3 - TypeScript compiler

#### Supported Platforms
- Windows (PowerShell)
- Node.js 18+
- Kiro IDE with MCP support

#### API Integration
- Studymate REST API v1.0.0
- Full endpoint coverage (auth, sets, cards, folders, study)
- OAuth integration support (Google, Facebook)
- Spaced repetition algorithm integration

### Known Limitations

1. **Authentication**
   - JWT tokens expire after 7 days
   - No automatic token refresh
   - Tokens stored in plain text in config

2. **API Dependency**
   - Requires running Studymate API server
   - No offline mode
   - No caching of API responses

3. **Platform Support**
   - Setup script is Windows PowerShell only
   - Manual setup required for Linux/macOS

4. **Features Not Implemented**
   - No support for classroom features
   - No test mode submission
   - No match game score submission
   - No password-protected set access
   - No OAuth login flow

### Future Considerations

Potential enhancements for future versions:
- Token refresh mechanism
- Offline caching
- Cross-platform setup script
- Classroom tool support
- Test and match game tools
- Batch operations for multiple sets
- Export functionality
- Statistics visualization
- Real-time study session tracking

---

## Version History

- **1.0.0** (2026-12-19) - Initial release with 18 tools, resource browsing, and comprehensive documentation
