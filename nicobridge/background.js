import { createNormalizedCapture } from './core/normalize.js';
import { saveCapture, saveWorkspaceData, getHistory, getWorkspaceCache } from './core/storage.js';
import { findAdapterByHost } from './core/router.js';
import { MESSAGE_TYPE } from './core/constants.js';

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'GET_CAPTURED_FLOWS') {
    handleGetCapturedFlows()
      .then(bulkData => sendResponse({ bulkData }))
      .catch(error => {
        console.error('[NicoBridge] Error getting flows:', error);
        sendResponse({ bulkData: null, error: error.message });
      });
    return true;
  }

  if (message.type !== MESSAGE_TYPE) return;

  handleCapture(message, sender)
    .then(() => sendResponse({ success: true }))
    .catch(error => {
      console.error('[NicoBridge] Handle capture error:', error);
      sendResponse({ success: false, error: error.message });
    });

  return true;
});

async function handleGetCapturedFlows() {
  const history = await getHistory();
  const workspaceCache = await getWorkspaceCache();

  const workspaceIds = [...new Set(history.map(f => f.source?.workspaceId).filter(Boolean))];
  
  const workspacesData = {};
  workspaceIds.forEach(wsId => {
    const wsData = workspaceCache[wsId] || {};
    workspacesData[wsId] = {
      availableFields: wsData.availableFields ? {
        status: 'captured',
        capturedAt: wsData.availableFields.capturedAt,
        data: wsData.availableFields.data
      } : { status: 'missing', capturedAt: null, data: null },
      tags: wsData.tags ? {
        status: 'captured',
        capturedAt: wsData.tags.capturedAt,
        data: wsData.tags.data
      } : { status: 'missing', capturedAt: null, data: null }
    };
  });

  const flows = history.map(item => ({
    flowId: item.flow?.id || null,
    flowName: item.flow?.name || null,
    capturedAt: item.capturedAt,
    workspaceId: item.source?.workspaceId || null,
    platform: item.source?.platform || 'unknown',
    data: item.data
  }));

  return {
    version: 'nicobridge.bulk.v1',
    exportedAt: Date.now(),
    totalFlows: flows.length,
    workspaces: workspacesData,
    flows
  };
}

async function handleCapture(message, sender) {
  try {
    const { pageUrl, requestUrl, payload } = message;
    
    if (!pageUrl || !requestUrl) {
      console.warn('[NicoBridge] Missing pageUrl or requestUrl');
      return;
    }

    let hostname;
    try {
      const url = new URL(pageUrl);
      hostname = url.hostname;
    } catch {
      try {
        const url = new URL(requestUrl);
        hostname = url.hostname;
      } catch {
        console.warn('[NicoBridge] Could not parse URLs');
        return;
      }
    }

    const adapter = findAdapterByHost(hostname);
    
    if (!adapter) {
      console.warn('[NicoBridge] No adapter found for:', hostname);
      return;
    }

    if (!adapter.isTargetRequest(requestUrl, 'GET', {}, pageUrl)) {
      return;
    }

    const parsed = adapter.parseCapture({ pageUrl, requestUrl, payload });
    
    if (!parsed) {
      console.warn('[NicoBridge] Could not parse capture');
      return;
    }

    if (parsed.kind === 'manychat.availableFields') {
      if (parsed.workspaceId) {
        await saveWorkspaceData(parsed.workspaceId, 'availableFields', parsed.raw);
        console.log('[NicoBridge] AvailableFields captured for workspace:', parsed.workspaceId);
      } else {
        console.warn('[NicoBridge] No workspaceId for availableFields, skipping');
      }
      return;
    }

    if (parsed.kind === 'manychat.tags') {
      if (parsed.workspaceId) {
        await saveWorkspaceData(parsed.workspaceId, 'tags', parsed.raw);
        console.log('[NicoBridge] Tags captured for workspace:', parsed.workspaceId);
      } else {
        console.warn('[NicoBridge] No workspaceId for tags, skipping');
      }
      return;
    }

    const normalized = createNormalizedCapture({
      platform: parsed.platform,
      kind: parsed.kind,
      host: parsed.host,
      pageUrl,
      requestUrl,
      workspaceId: parsed.workspaceId,
      flowId: parsed.flowId,
      flowName: parsed.flowName,
      data: parsed.raw
    });

    await saveCapture(normalized);
    console.log('[NicoBridge] Flow capture saved:', normalized.flow?.name);
    
  } catch (error) {
    console.error('[NicoBridge] Error processing capture:', error);
    throw error;
  }
}

chrome.runtime.onInstalled.addListener(() => {
  console.log('[NicoBridge] Extension installed');
});
