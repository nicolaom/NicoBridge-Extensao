import { VERSION } from './constants.js';

export function createNormalizedCapture({ platform, kind, host, pageUrl, requestUrl, workspaceId, flowId, flowName, data }) {
  const capture = {
    version: VERSION,
    capturedAt: Date.now(),
    source: {
      platform,
      kind: kind || `${platform}.flow`,
      host,
      pageUrl,
      requestUrl,
      workspaceId: workspaceId || null
    },
    data
  };

  if (kind === 'manychat.flow' || kind === 'botconversa.flow' || !kind) {
    capture.flow = {
      id: flowId || 'unknown',
      name: flowName || 'Untitled'
    };
  }

  return capture;
}
