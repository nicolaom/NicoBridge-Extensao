import { createNormalizedCapture } from './core/normalize.js';
import { saveCapture } from './core/storage.js';
import { findAdapterByHost } from './core/router.js';
import { MESSAGE_TYPE } from './core/constants.js';

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.type !== MESSAGE_TYPE) return;

  handleCapture(message, sender)
    .then(() => sendResponse({ success: true }))
    .catch(error => {
      console.error('[NicoBridge] Handle capture error:', error);
      sendResponse({ success: false, error: error.message });
    });

  return true;
});

async function handleCapture(message, sender) {
  try {
    const { pageUrl, requestUrl, payload } = message;
    
    const url = new URL(pageUrl);
    const adapter = findAdapterByHost(url.hostname);
    
    if (!adapter) {
      console.warn('[NicoBridge] No adapter found for:', url.hostname);
      return;
    }

    if (!adapter.isTargetRequest(requestUrl, 'GET', {})) {
      return;
    }

    const parsed = adapter.parseCapture({ pageUrl, requestUrl, payload });
    
    const normalized = createNormalizedCapture({
      platform: parsed.platform,
      host: parsed.host,
      pageUrl,
      requestUrl,
      flowId: parsed.flowId,
      flowName: parsed.flowName,
      data: parsed.raw
    });

    await saveCapture(normalized);
    console.log('[NicoBridge] Capture saved:', normalized.flow.name);
    
  } catch (error) {
    console.error('[NicoBridge] Error processing capture:', error);
    throw error;
  }
}

chrome.runtime.onInstalled.addListener(() => {
  console.log('[NicoBridge] Extension installed');
});
