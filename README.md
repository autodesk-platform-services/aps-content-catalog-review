# APS Content Catalog App

A Node.js web application for navigating and interacting with Autodesk Platform Services (APS) Content Catalog API. Navigate through Forma/ACC hubs, collections, contents, revisions, and representations with 3-legged OAuth authentication.

## Features

- 3-Legged OAuth authentication with Autodesk credentials
- Navigate hierarchy: Hubs → Collections → Contents → Revisions → Representations
- View 3D/2D models online using APS Viewer
- Download content and representations
- Automatic token refresh
- Session management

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
APS_CALLBACK_URL=http://localhost:3000/oauth/callback
SESSION_SECRET=generate_a_random_string_here
PORT=3000
```

### 3. Configure APS Application

In your APS application settings at https://aps.autodesk.com/myapps:

1. Add callback URL: `http://localhost:3000/oauth/callback`
2. Ensure the following scopes are enabled:
   - `data:read`
   - `viewables:read`
   - `bucket:read`

### 4. Run the Application

```bash
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

The app will be available at http://localhost:3000

## Usage

1. Open http://localhost:3000 in your browser
2. Click "Login with Autodesk"
3. Authorize the application
4. Navigate through your hubs, collections, contents, and revisions
5. View models in the APS Viewer or download representations

## Project Structure

```
aps-content-catalog-app/
├── server.js                  # Main Express server
├── routes/
│   ├── auth.js               # OAuth routes
│   └── api.js                # API endpoints
├── middleware/
│   └── auth.js               # Authentication middleware
├── services/
│   └── aps-client.js         # APS API client
├── public/
│   ├── index.html            # Main app page
│   ├── login.html            # Login page
│   ├── styles.css            # Styles
│   └── js/
│       ├── app.js            # Main app logic
│       └── viewer.js         # Viewer integration
└── .env                      # Environment variables (not in git)
```

## API Endpoints

### Authentication
- `GET /oauth/login` - Initiate OAuth login
- `GET /oauth/callback` - OAuth callback handler
- `GET /oauth/logout` - Logout and destroy session
- `GET /oauth/status` - Check authentication status

### Data API (all require authentication)
- `GET /api/hubs` - Get accessible hubs
- `GET /api/collections/:hubId` - Get collections in a hub
- `GET /api/contents/:collectionId` - Get contents in a collection
- `GET /api/revisions/:contentId` - Get revisions of a content
- `GET /api/representations/:revisionId` - Get representations of a revision
- `GET /api/download/:representationId` - Get signed download URL
- `GET /api/viewer/token` - Get token for APS Viewer

## Technologies Used

- **Backend**: Node.js, Express
- **Authentication**: 3-Legged OAuth 2.0
- **Frontend**: Vanilla JavaScript, HTML5, CSS3
- **Viewer**: Autodesk Forge Viewer
- **APIs**: APS Content Catalog API, Data Management API, Model Derivative API

## Security Notes

- Never commit `.env` file to version control
- Session secrets should be random and secure
- Use HTTPS in production
- Tokens are stored securely in server-side sessions

## Troubleshooting

### "Authentication failed" error
- Verify your Client ID and Client Secret are correct
- Ensure callback URL matches exactly what's configured in APS app

### "Failed to fetch hubs" error
- Check that your account has access to at least one ACC/Forma hub
- Verify the required scopes are enabled in your APS app

### Token expired errors
- The app automatically refreshes tokens, but if issues persist, try logging out and back in

## License

MIT
