# APS Content Catalog App - Implementation Plan

**Last Updated:** April 28, 2026  
**Current Status:** Phase 1, 2 & 3 Complete ✅ | Phase 4 Pending ⏳  
**Progress:** 85% Complete

---

## Project Overview
Build a Node.js web application to navigate and interact with APS Content Catalog API (Forma/ACC), with 3-legged OAuth authentication, APS Viewer integration, and download capabilities.

## Tech Stack
- **Backend**: Node.js + Express
- **Frontend**: Plain HTML/CSS/JavaScript (Vanilla JS)
- **Authentication**: 3-Legged OAuth (3LO)
- **Viewer**: APS Viewer for 3D/2D model viewing
- **Deployment**: Local development

## Core Features
1. User authentication with Autodesk credentials (3LO)
2. Navigate hierarchy: Hubs → Collections → Contents → Revisions → Representations
3. View content online using APS Viewer
4. Download content/representations

---

## Implementation Status

### ✅ Phase 1: Project Setup & Authentication - COMPLETE
**Status:** Fully implemented and tested
- ✅ Node.js project initialized with all dependencies
- ✅ Environment configuration (.env file) created
- ✅ 3-Legged OAuth flow implemented
- ✅ Session management configured
- ✅ Authentication middleware created
- ✅ APS API client service built
- ✅ All backend API endpoints implemented
- ✅ Server running on http://localhost:3002
- ✅ Basic login and index pages created

**Files Created:**
- `package.json`, `.env`, `.gitignore`, `README.md`
- `server.js` - Main Express server
- `routes/auth.js` - OAuth routes
- `routes/api.js` - API endpoints (hubs, collections, contents, revisions, representations, download, viewer token)
- `middleware/auth.js` - Authentication middleware with auto token refresh
- `services/aps-client.js` - APS API client wrapper
- `public/login.html` - Basic login page
- `public/index.html` - Basic main page placeholder

### 🔄 Phase 2: Backend API Endpoints - COMPLETE
**Status:** All endpoints implemented in Phase 1
- ✅ Hubs endpoint
- ✅ Collections endpoint
- ✅ Contents endpoint
- ✅ Revisions endpoint
- ✅ Representations endpoint
- ✅ Download endpoint (signed URL)
- ✅ Viewer token endpoint

### ✅ Phase 3: Frontend Implementation - COMPLETE
**Status:** Fully implemented with professional UI
- ✅ Complete HTML structure with proper layout
- ✅ Professional login page with styling
- ✅ Navigation interface with interactive breadcrumbs
- ✅ APS Viewer integration (Forge Viewer SDK)
- ✅ Download functionality with signed URLs
- ✅ Professional CSS styling with responsive design
- ✅ Complete JavaScript application logic
- ✅ Viewer management class
- ✅ Loading states and error handling
- ✅ Interactive navigation through hierarchy

**Files Created:**
- `public/index.html` - Main application interface (complete rewrite)
- `public/login.html` - Professional login page
- `public/styles.css` - Complete styling with responsive design (~450 lines)
- `public/js/app.js` - Main application logic and navigation (~400 lines)
- `public/js/viewer.js` - Viewer manager class (~150 lines)

### ⏳ Phase 4: Error Handling & Polish - PENDING
**Status:** Not started
- ⏳ Comprehensive error handling
- ⏳ Loading states and spinners
- ⏳ Enhanced security measures
- ⏳ User experience improvements

---

## Implementation Steps

### Phase 1: Project Setup & Authentication

#### Step 1.1: Initialize Node.js Project
- Create `package.json` with required dependencies:
  - `express` - web server
  - `express-session` - session management
  - `axios` - HTTP client for APS API calls
  - `dotenv` - environment variables
  - `cookie-parser` - cookie handling

#### Step 1.2: Environment Configuration
- Create `.env` file for:
  - `APS_CLIENT_ID` - Your APS application client ID
  - `APS_CLIENT_SECRET` - Your APS application client secret
  - `APS_CALLBACK_URL` - OAuth callback URL (e.g., `http://localhost:3000/oauth/callback`)
  - `SESSION_SECRET` - Random string for session encryption
  - `PORT` - Server port (default: 3000)

#### Step 1.3: Implement 3-Legged OAuth
- **Route**: `GET /login` - Redirect to Autodesk authorization page
- **Route**: `GET /oauth/callback` - Handle OAuth callback
- **Functionality**:
  - Exchange authorization code for access token
  - Store access token and refresh token in session
  - Handle token refresh when expired
- **Scopes needed**:
  - `data:read` - Read data from ACC/BIM360
  - `viewables:read` - View models in APS Viewer
  - `bucket:read` - Read from OSS buckets

#### Step 1.4: Session Management
- Set up Express session middleware
- Store user authentication state
- Implement middleware to protect routes (check if user is authenticated)

---

### Phase 2: Backend API Endpoints

#### Step 2.1: Hubs Endpoint
- **Route**: `GET /api/hubs`
- **APS API**: `GET https://developer.api.autodesk.com/project/v1/hubs`
- **Response**: List of accessible hubs (Forma/ACC accounts)

#### Step 2.2: Collections Endpoint
- **Route**: `GET /api/collections/:hubId`
- **APS API**: `GET https://developer.api.autodesk.com/content-catalog/v2/collections`
  - Query param: `filter[hubId]={hubId}`
- **Response**: Collections within the specified hub

#### Step 2.3: Contents Endpoint
- **Route**: `GET /api/contents/:collectionId`
- **APS API**: `GET https://developer.api.autodesk.com/content-catalog/v2/contents`
  - Query param: `filter[collectionId]={collectionId}`
- **Response**: Contents within the specified collection

#### Step 2.4: Revisions Endpoint
- **Route**: `GET /api/revisions/:contentId`
- **APS API**: `GET https://developer.api.autodesk.com/content-catalog/v2/revisions`
  - Query param: `filter[contentId]={contentId}`
- **Response**: Revisions for the specified content

#### Step 2.5: Representations Endpoint
- **Route**: `GET /api/representations/:revisionId`
- **APS API**: `GET https://developer.api.autodesk.com/content-catalog/v2/representations`
  - Query param: `filter[revisionId]={revisionId}`
- **Response**: Representations for the specified revision

#### Step 2.6: Download Endpoint
- **Route**: `GET /api/download/:representationId`
- **APS API**: `GET https://developer.api.autodesk.com/content-catalog/v2/representations/{representationId}/signedUrl`
- **Functionality**: 
  - Get signed URL from APS
  - Proxy download or return signed URL to client
  - Handle different representation types (SVF, PDF, etc.)

#### Step 2.7: Viewer Token Endpoint
- **Route**: `GET /api/viewer/token`
- **Functionality**: Generate 2-legged token for APS Viewer
- **Note**: Viewer needs public token, convert 3LO token or use 2LO for viewer access

---

### Phase 3: Frontend Implementation

#### Step 3.1: Main HTML Structure
- **File**: `public/index.html`
- **Sections**:
  - Header with login/logout button
  - Breadcrumb navigation
  - Content tree/list view
  - Viewer container (initially hidden)
  - Download panel

#### Step 3.2: Authentication UI
- **Login page** (`public/login.html`):
  - Simple page with "Login with Autodesk" button
  - Redirect to `/login` endpoint
- **Callback handling**:
  - After successful OAuth, redirect to main app

#### Step 3.3: Navigation Interface
- **Hierarchical navigation**:
  - Display hubs as cards/list
  - Click hub → show collections
  - Click collection → show contents
  - Click content → show revisions
  - Click revision → show representations
- **Breadcrumb trail**: Show current path (Hub > Collection > Content > Revision)
- **Back navigation**: Allow users to go back up the hierarchy

#### Step 3.4: APS Viewer Integration
- **Include Viewer SDK**:
  ```html
  <link rel="stylesheet" href="https://developer.api.autodesk.com/modelderivative/v2/viewers/7.*/style.min.css">
  <script src="https://developer.api.autodesk.com/modelderivative/v2/viewers/7.*/viewer3D.min.js"></script>
  ```
- **Viewer initialization**:
  - Initialize viewer with token from backend
  - Load model URN when representation is selected
  - Handle viewer events (model loaded, selection, etc.)

#### Step 3.5: Download Functionality
- **Download button**: For each representation
- **Download process**:
  - Call `/api/download/:representationId`
  - Show download progress if possible
  - Save file with appropriate name

#### Step 3.6: Styling
- **File**: `public/styles.css`
- **Design approach**:
  - Clean, modern interface
  - Responsive layout
  - Loading indicators
  - Error messages styling
  - Viewer container with proper sizing

#### Step 3.7: JavaScript Application Logic
- **File**: `public/app.js`
- **Functions**:
  - `fetchHubs()` - Load and display hubs
  - `fetchCollections(hubId)` - Load collections for hub
  - `fetchContents(collectionId)` - Load contents
  - `fetchRevisions(contentId)` - Load revisions
  - `fetchRepresentations(revisionId)` - Load representations
  - `loadInViewer(urn)` - Initialize and load model in viewer
  - `downloadRepresentation(representationId)` - Handle download
  - `updateBreadcrumb(path)` - Update navigation breadcrumb
  - `handleError(error)` - Display user-friendly errors

---

### Phase 4: Error Handling & Polish

#### Step 4.1: Error Handling
- Handle API errors gracefully
- Display user-friendly error messages
- Handle token expiration (redirect to login)
- Handle network errors

#### Step 4.2: Loading States
- Show loading spinners during API calls
- Disable buttons during operations
- Show progress for downloads

#### Step 4.3: Security
- Validate all inputs
- Sanitize data before displaying
- Implement CSRF protection
- Use secure session cookies
- Follow secure coding rules (no hardcoded secrets, input validation, etc.)

---

## File Structure
```
aps-content-catalog-app/
├── .env                          # Environment variables (not in git)
├── .gitignore                    # Git ignore file
├── package.json                  # Node.js dependencies
├── server.js                     # Main Express server
├── routes/
│   ├── auth.js                   # Authentication routes
│   └── api.js                    # API endpoints for APS calls
├── middleware/
│   └── auth.js                   # Authentication middleware
├── services/
│   └── aps-client.js             # APS API client wrapper
├── public/
│   ├── index.html                # Main application page
│   ├── login.html                # Login page
│   ├── styles.css                # Application styles
│   └── js/
│       ├── app.js                # Main application logic
│       └── viewer.js             # Viewer integration logic
└── README.md                     # Project documentation
```

---

## API References to Use

### Content Catalog API (Primary)
- Base URL: `https://developer.api.autodesk.com/content-catalog/v2`
- Documentation: https://aps-stg.autodesk.com/en/docs/content_catalog/v2/reference/http/

### Additional APS APIs
1. **Data Management API** (for hubs):
   - `GET /project/v1/hubs`
2. **Model Derivative API** (for viewer):
   - Translate models for viewing
3. **Authentication API** (OAuth):
   - Three-legged OAuth flow

---

## Development Workflow

1. **Start with backend skeleton**:
   - Server setup
   - OAuth implementation
   - Test authentication flow

2. **Implement API endpoints one by one**:
   - Test each endpoint with tools like Postman
   - Verify data structure

3. **Build frontend progressively**:
   - Start with static HTML
   - Add navigation logic
   - Integrate viewer
   - Add download functionality

4. **Testing & refinement**:
   - Test full navigation flow
   - Test viewer with different model types
   - Test download functionality
   - Fix bugs and improve UX

---

## Prerequisites

Before implementation, you'll need:
1. APS application credentials (Client ID & Secret) from https://aps.autodesk.com/myapps
2. Callback URL configured in APS app: `http://localhost:3000/oauth/callback`
3. Access to an ACC/Forma hub with content for testing

---

## Estimated Components Count

- **7-8 backend files** (server, routes, middleware, services)
- **4-5 frontend files** (HTML, CSS, JavaScript)
- **~1200-1500 lines of code** total

---

## Next Steps

### ✅ Completed:
1. ✅ Project structure created
2. ✅ Phase 1 - Authentication implemented and tested
3. ✅ Phase 2 - All API endpoints implemented
4. ✅ Server running successfully on http://localhost:3002
5. ✅ Dependencies installed (85 packages)

### 🔜 Remaining Tasks:

**Phase 4: Polish & Error Handling (Optional Enhancements)**
1. Add comprehensive error handling and user feedback
2. Implement loading states and progress indicators
3. Enhance security measures
4. Improve overall user experience

**Current Status:** Full application complete and ready to test!
**All core features implemented:** Authentication, Navigation, Viewer, Download

**To Test:**
1. Restart the server to load new frontend files
2. Visit http://localhost:3002
3. Login with Autodesk credentials
4. Navigate through Hubs → Collections → Contents → Revisions → Representations
5. View models in 3D viewer
6. Download representations
