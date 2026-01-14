# NicoBridge - Chrome Extension

## Overview
NicoBridge is a Chrome extension (Manifest V3) that captures and exports JSON from workflows when users open/edit flows in supported tools like ManyChat and BotConversa.

## Project Structure
```
nicobridge/
├── manifest.json          # Chrome extension manifest v3
├── background.js          # Service worker (processes captures)
├── content.js             # Content script (injects into pages)
├── inject.js              # Intercepts fetch/XHR in page context
├── popup.html             # Extension popup UI
├── popup.js               # Popup logic
├── server.js              # Documentation server (for Replit preview)
├── adapters/
│   ├── index.js           # Adapter registry
│   ├── manychat.js        # ManyChat adapter
│   └── botconversa.js     # BotConversa adapter
├── core/
│   ├── constants.js       # Global constants
│   ├── normalize.js       # Capture normalization
│   ├── router.js          # Adapter routing
│   └── storage.js         # Chrome storage management
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── README.md
```

## Architecture
- **Core**: Platform-agnostic engine for intercepting requests and storing captures
- **Adapters**: Modular adapters per platform (ManyChat implemented)
- **Normalized Format**: All captures saved in standardized format (nicobridge.capture.v1)

## Platforms Supported
- **ManyChat** (app.manychat.com) - Flow, Fields, Tags
- **BotConversa** (app.botconversa.com.br) - Flow

## ManyChat Endpoints Captured
1. **Flow** - `/flow/getFlowData` - Main flow JSON
2. **Available Fields** - `/subscribers/availableFields` - Subscriber fields
3. **Tags** - `/tags/list` - Workspace tags

## BotConversa Endpoints Captured
1. **Flow** - `/api/v1/blocks/flow/<flow_id>/` - Main flow JSON

## Storage Structure
- `lastCapture` - Last captured flow
- `captureHistory` - Array of up to 100 unique flows (no duplicates by flowId)
- `manychatWorkspaceCache` - Cache per workspace with availableFields and tags

## Key Features
- Intercepts fetch/XHR to capture workflow JSON
- **No duplicates**: Same flowId updates existing entry instead of creating new
- Stores up to 100 unique flows in chrome.storage.local
- Workspace cache for availableFields and tags data
- **Bulk Export**: Select multiple flows via checkboxes, export as single JSON
- Unified bundle export (flow + availableFields + tags)
- Popup with preview, copy, download, and history
- All data processed locally - no external servers

## How to Use
1. Download the `nicobridge/` folder
2. Load in Chrome via chrome://extensions (Developer mode)
3. Open ManyChat and edit a flow
4. Click NicoBridge icon to view/export captured JSON

## Adding New Adapters
Create new adapter in `adapters/` with: id, name, matches, isFlowPage, isTargetRequest, classifyRequest, extractWorkspaceId, parseCapture

## Color Palette
- Primary Dark: #0e1a36
- Primary Accent: #3a81f5
- Light Background: #f1effa
- Secondary: #26348c
