# APS Content Catalog Navigator

[![Node.js](https://img.shields.io/badge/Node.js-18%2B-green.svg)](https://nodejs.org/)
[![Express](https://img.shields.io/badge/Express-4.x-blue.svg)](https://expressjs.com/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![APS](https://img.shields.io/badge/APS-v2-orange.svg)](https://aps.autodesk.com/)

A comprehensive Node.js web application for navigating and interacting with Autodesk Platform Services (APS) Content Catalog API. Navigate through Forma/ACC hubs, collections, contents, revisions, and representations with 3-legged OAuth authentication and advanced features.

### Topics

`nodejs` `express` `aps` `autodesk` `content-catalog` `forma` `acc` `oauth2` `3d-viewer` `svf2` `model-derivative` `data-management` `oss` `tree-view` `pagination` `ai-generated`

> **⚠️ AI-Generated Code Disclaimer**  
> This project was developed with assistance from Cursor AI. All code, documentation, and implementation were generated through AI-assisted development. While the code has been tested and reviewed, users should verify functionality for their specific use cases.

## Demo Video

📺 **Watch the application in action** - See navigation, preview, translation, and download features:

[![APS Content Catalog Navigator Demo](https://img.youtube.com/vi/f-9JL_nDoUM/maxresdefault.jpg)](https://www.youtube.com/watch?v=f-9JL_nDoUM)

**[Click here to watch the demo video](https://www.youtube.com/watch?v=f-9JL_nDoUM)**

## Features

### 🔐 Authentication & User Management
- 3-Legged OAuth 2.0 authentication with Autodesk credentials
- User profile display in navigation (shows logged-in username)
- Automatic token refresh
- Secure session management

### 🌲 Content Navigation
- **Tree View UI** for intuitive hierarchical navigation
- Navigate: Hubs → Collections → Contents → Revisions → Representations
- **Pagination support** - automatically loads all pages of results
- **Collection-based filtering** - contents filtered by selected collection
- Expand/collapse nodes with lazy loading
- Filter representations by `productVersion` (only shows valid representations)

### 🎨 Visualization & Preview
- **Auto-preview images** - automatically displays preview image when selecting a representation
- View 3D/2D models online using APS Viewer (SVF2)
- **RVT Translation Workflow** - automatically translates RVT files to SVF2 for viewing:
  - Downloads RVT from Content Catalog
  - Uploads to OSS bucket (using modern signed S3 upload)
  - Translates to SVF2 format
  - Polls for completion and loads in viewer

### 📥 Download Management
- **Multi-type downloads** - dropdown selector for download types:
  - Content (actual file)
  - Type Catalog
  - Preview Image
- **Smart filename generation** - `{contentName}_{revisionNumber}_{representationName}.ext`
- Automatic file extension detection
- Direct download via signed URLs

## Prerequisites

1. Node.js (v18 or higher recommended)
2. APS Application credentials from https://aps.autodesk.com/myapps
3. Access to an ACC/Forma hub with content for testing

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Edit `.env` and fill in your credentials:

```env
APS_CLIENT_ID=your_client_id_here
APS_CLIENT_SECRET=your_client_secret_here
APS_CALLBACK_URL=http://localhost:3002/oauth/callback
SESSION_SECRET=generate_a_random_string_here
PORT=3002

# APS API Base URLs (usually don't need to change)
APS_AUTH_URL=https://developer.api.autodesk.com/authentication/v2
APS_API_URL=https://developer.api.autodesk.com

# OSS Bucket for RVT translation (must be globally unique, lowercase)
APS_BUCKET_KEY=your-unique-bucket-name
```

### 3. Configure APS Application

In your APS application settings at https://aps.autodesk.com/myapps:

1. Add callback URL: `http://localhost:3002/oauth/callback`
2. Ensure the following scopes are enabled:
   - `data:read` - Read Content Catalog data
   - `data:write` - Upload files to OSS
   - `viewables:read` - View models in viewer
   - `bucket:read` - Read from OSS buckets
   - `bucket:create` - Create OSS buckets for translation
   - `user-profile:read` - Display user information

### 4. Run the Application

```bash
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

The app will be available at http://localhost:3002

## Usage

### Getting Started
1. Open http://localhost:3002 in your browser
2. Click "Login with Autodesk"
3. Authorize the application with your Autodesk account
4. You'll see your username displayed in the navigation bar

### Navigating Content
1. **Expand hubs** - Click the arrow next to a hub to see collections
2. **View collections** - Expand a collection to see its contents
3. **Browse contents** - Expand content to see revision history
4. **Select revisions** - Expand a revision to see available representations
5. **Choose representation** - Click on a representation to:
   - View preview image (loads automatically)
   - View in 3D (for models with derivatives or RVT files)
   - Download with selected type

### Viewing Models
- **Pre-translated models**: Click "View in 3D" to load immediately
- **RVT files**: Click "View in 3D" to trigger automatic translation:
  1. App downloads RVT from Content Catalog
  2. Uploads to OSS bucket
  3. Submits translation job to SVF2
  4. Polls for completion (displays progress)
  5. Loads model in viewer when ready

### Downloading Files
1. Select a representation
2. Choose download type from dropdown:
   - **Content** - The actual file
   - **Type Catalog** - Type catalog data
   - **Preview Image** - Thumbnail/preview
3. Click "Download" button
4. File downloads with smart naming: `ContentName_RevisionNumber_ProductVersion.ext`

## Project Structure

```
aps-content-catalog-review/
├── server.js                       # Main Express server
├── routes/
│   ├── auth.js                    # OAuth routes & user profile
│   └── api.js                     # API endpoints (Content Catalog, Translation)
├── middleware/
│   └── auth.js                    # Authentication middleware with token refresh
├── services/
│   └── aps-client.js              # APS API client with pagination & OSS upload
├── public/
│   ├── index.html                 # Main app with tree view
│   ├── login.html                 # Login page
│   ├── styles.css                 # Styles with tree view UI
│   └── js/
│       ├── tree-app.js            # Tree navigation & translation logic
│       └── viewer.js              # APS Viewer integration
├── .env                           # Environment variables (not in git)
├── .env.example                   # Environment template
├── IMPLEMENTATION_PLAN.md         # Development plan & progress
└── README.md                      # This file
```

## API Endpoints

### Authentication
- `GET /oauth/login` - Initiate OAuth login flow
- `GET /oauth/callback` - OAuth callback handler (exchanges code for token)
- `GET /oauth/logout` - Logout and destroy session
- `GET /oauth/status` - Check authentication status

### Content Catalog API (all require authentication)
- `GET /api/hubs` - Get all accessible hubs (with pagination)
- `GET /api/hubs/:hubId/collections` - Get collections in a hub (with pagination)
- `GET /api/hubs/:hubId/contents?collectionId={id}` - Get contents filtered by collection (with pagination)
- `GET /api/hubs/:hubId/contents/:contentId/revisions` - Get revisions of a content (with pagination)
- `GET /api/hubs/:hubId/contents/:contentId/revisions/:revisionId/representations` - Get representations (filtered, with pagination)
- `POST /api/hubs/:hubId/contents/:contentId/revisions/:revisionId/representations/:representationId/download?type={type}` - Get signed download URL

### User & Viewer
- `GET /api/user/me` - Get current user profile information
- `GET /api/viewer/token` - Get 2-legged token for APS Viewer

### Translation (for RVT files)
- `POST /api/translate` - Submit RVT file for translation to SVF2
  - Body: `{ hubId, contentId, revisionId, representationId, fileName }`
  - Returns: `{ urn, status }`
- `GET /api/translate/status/:urn` - Check translation progress
  - Returns: `{ status, progress, manifest }`

## Technologies Used

- **Backend**: Node.js, Express.js
- **Authentication**: 3-Legged OAuth 2.0 with automatic token refresh
- **Frontend**: Vanilla JavaScript, HTML5, CSS3 (no framework dependencies)
- **Viewer**: Autodesk Platform Services Viewer (SVF2)
- **APIs**: 
  - APS Content Catalog API v2 (primary)
  - APS Data Management API (OSS buckets)
  - APS Model Derivative API (translation to SVF2)
  - APS Authentication API (OAuth & user profile)
- **HTTP Client**: Axios
- **Session Management**: Express-session with cookie-parser

## Security Notes

- Never commit `.env` file to version control
- Session secrets should be random and secure
- Use HTTPS in production
- Tokens are stored securely in server-side sessions

## Key Implementation Details

### Pagination
All list endpoints automatically fetch all pages of results using the `pagination.nextUrl` field from the API response. This ensures you see all available items even when there are hundreds or thousands of entries.

### Modern OSS Upload
The application uses the latest signed S3 upload method for uploading RVT files to OSS buckets:
1. `GET /oss/v2/buckets/{bucket}/objects/{object}/signeds3upload` - Get signed URL
2. `PUT` to S3 URL - Upload file
3. `POST /oss/v2/buckets/{bucket}/objects/{object}/signeds3upload` - Complete upload

This replaces the deprecated direct PUT endpoint.

### Representation Filtering
Only representations with a `productVersion` field are displayed in the tree. This filters out invalid or incomplete representations.

### Smart Filename Generation
Downloaded files are named using the pattern: `{ContentName}_{RevisionNumber}_{ProductVersion}.{ext}`

Example: `Technical_school_1_2027.rvt`

## Troubleshooting

### "Authentication failed" error
- Verify your Client ID and Client Secret are correct
- Ensure callback URL matches exactly: `http://localhost:3002/oauth/callback`
- Check that all required scopes are enabled in your APS app

### "Failed to fetch hubs" error
- Check that your account has access to at least one ACC/Forma hub
- Verify the required scopes are enabled in your APS app
- Ensure your APS app has the correct permissions

### Token expired errors
- The app automatically refreshes tokens using the refresh token
- If issues persist, try logging out and logging back in
- Check that your session secret is set in `.env`

### Translation fails for RVT files
- Ensure `bucket:create` and `data:write` scopes are enabled
- Verify `APS_BUCKET_KEY` is set to a unique value (globally unique across all APS apps)
- Check that your 2-legged token has sufficient permissions
- OSS bucket names must be lowercase and globally unique

### Preview images not loading
- Some representations may not have preview images available
- Check browser console for specific error messages
- Verify the representation has a valid preview image type

### Tree view not loading items
- Check browser console for API errors
- Verify pagination is working correctly in Network tab
- Ensure the data structure matches expected format (check console logs)

## Development Notes

- The app uses port 3002 by default (configurable via `.env`)
- Session cookies are HTTP-only for security
- All API calls require authentication middleware
- Frontend uses lazy loading - child nodes load only when expanded
- Translation progress is polled every 5 seconds with a 5-minute timeout

## Future Enhancements

Potential features for future development:
- Search functionality across content
- Bulk download support
- Translation status dashboard
- Model comparison tools
- Metadata viewer
- Export capabilities
- Multi-language support

## About

APS Content Catalog Navigator - A comprehensive Node.js application for navigating Autodesk Platform Services Content Catalog API with tree view, auto-translation, and smart downloads.

### Resources
- [Documentation](./IMPLEMENTATION_PLAN.md)
- [Demo Video](https://www.youtube.com/watch?v=f-9JL_nDoUM)

### Related Projects
- [APS SDK Node](https://github.com/autodesk-platform-services/aps-sdk-node)
- [APS Tutorials](https://aps.autodesk.com/tutorials)

## Contributing

Contributions are welcome! Please feel free to submit issues or pull requests.

## Disclaimer

**AI-Generated Code**: This entire project, including all source code, documentation, API integrations, and features, was generated using Cursor AI-assisted development. The code represents an AI-generated implementation of the APS Content Catalog API integration.

**Important Notes**:
- All code was created through AI assistance and should be reviewed before production use
- The implementation follows APS API best practices as understood by the AI
- Users should test thoroughly in their own environments
- No warranty is provided for production readiness or completeness
- Always refer to official Autodesk Platform Services documentation for authoritative guidance

## Written by

AI-Generated with [Cursor](https://cursor.sh/) - AI-powered code editor

**Human Oversight**: Zhong Wu, Autodesk Partner Development

## License

MIT
