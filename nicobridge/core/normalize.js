import { VERSION } from './constants.js';

export function createNormalizedCapture({ platform, host, pageUrl, requestUrl, flowId, flowName, data }) {
  return {
    version: VERSION,
    capturedAt: Date.now(),
    source: {
      platform,
      host,
      pageUrl,
      requestUrl
    },
    flow: {
      id: flowId || 'unknown',
      name: flowName || 'Untitled'
    },
    data
  };
}
