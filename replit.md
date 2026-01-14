# NicoBridge - Chrome Extension

## Overview
NicoBridge is a Chrome extension (Manifest V3) for exporting, backing up, and migrating automation flows from chatbot and marketing automation platforms. It observes HTTP responses the browser already receives, normalizes data into a unified format, and stores everything locally. No data is sent to external servers.

## Project Structure
```
nicobridge/
├── manifest.json          # Chrome extension manifest v3
├── background.js          # Service worker (processes captures)
├── content.js             # Content script (bridges inject to background)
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
└── README.md              # Full documentation with usage, privacy, legal info
```

## Architecture
- **Inject Script**: Observes HTTP responses (fetch/XHR) in page context
- **Content Script**: Bridges injected script to background service worker
- **Background Script**: Processes captures via adapters, normalizes, stores locally
- **Adapters**: Modular platform-specific logic (ManyChat, BotConversa)
- **Normalized Format**: All captures saved as nicobridge.capture.v1

## Platforms Supported
| Platform | Host | Data Captured |
|----------|------|---------------|
| ManyChat | app.manychat.com | Flow, Fields, Tags |
| BotConversa | app.botconversa.com.br | Flow |

## Endpoints Captured
### ManyChat
- `/flow/getFlowData` - Main flow JSON
- `/subscribers/availableFields` - Subscriber fields
- `/tags/list` - Workspace tags

### BotConversa
- `/api/v1/blocks/flow/<flow_id>/` - Main flow JSON

## Storage Structure
- `lastCapture` - Last captured flow
- `captureHistory` - Up to 100 unique flows (deduped by flowId)
- `manychatWorkspaceCache` - Cache per workspace (availableFields, tags)

## Key Features
- Automatic capture when flows are opened
- Deduplication by flow ID (updates existing instead of duplicating)
- Workspace cache for auxiliary data
- Export modes: single flow bundle or bulk multi-flow export
- nicobridge.bundle.v1 and nicobridge.bulk.v1 export formats
- 100% local processing - no external servers

## Privacy & Security
- No data sent externally
- No cookies accessed
- No authentication manipulated
- Observes only responses browser already receives

## Adding New Adapters
1. Create adapter in `adapters/newplatform.js` with: id, name, matches, isFlowPage, isTargetRequest, classifyRequest, extractWorkspaceId, parseCapture
2. Register in `adapters/index.js`
3. Add host to manifest.json host_permissions
4. Update normalize.js if new kind needed

## Color Palette
- Primary Dark: #0e1a36
- Primary Accent: #3a81f5
- Light Background: #f1effa
- Secondary: #26348c

## Legal
- Not affiliated with ManyChat or BotConversa
- MIT License
- See README.md for full terms and disclaimers
