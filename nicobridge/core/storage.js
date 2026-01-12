import { MAX_HISTORY_SIZE, STORAGE_KEYS } from './constants.js';

export async function getLastCapture() {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEYS.LAST_CAPTURE);
    return result[STORAGE_KEYS.LAST_CAPTURE] || null;
  } catch (error) {
    console.error('[NicoBridge] Error getting last capture:', error);
    return null;
  }
}

export async function getHistory() {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEYS.HISTORY);
    return result[STORAGE_KEYS.HISTORY] || [];
  } catch (error) {
    console.error('[NicoBridge] Error getting history:', error);
    return [];
  }
}

export async function saveCapture(capture) {
  try {
    const history = await getHistory();
    const flowId = capture.flow?.id;
    
    const existingIndex = flowId 
      ? history.findIndex(item => item.flow?.id === flowId)
      : -1;
    
    if (existingIndex >= 0) {
      history.splice(existingIndex, 1);
    }
    
    history.unshift(capture);
    
    if (history.length > MAX_HISTORY_SIZE) {
      history.pop();
    }
    
    await chrome.storage.local.set({
      [STORAGE_KEYS.LAST_CAPTURE]: capture,
      [STORAGE_KEYS.HISTORY]: history
    });
    
    console.log(`[NicoBridge] Saved flow ${flowId || 'unknown'}${existingIndex >= 0 ? ' (updated existing)' : ''}`);
    return true;
  } catch (error) {
    console.error('[NicoBridge] Error saving capture:', error);
    return false;
  }
}

export async function clearHistory() {
  try {
    await chrome.storage.local.set({
      [STORAGE_KEYS.LAST_CAPTURE]: null,
      [STORAGE_KEYS.HISTORY]: []
    });
    return true;
  } catch (error) {
    console.error('[NicoBridge] Error clearing history:', error);
    return false;
  }
}

export async function getWorkspaceCache() {
  try {
    const result = await chrome.storage.local.get(STORAGE_KEYS.WORKSPACE_CACHE);
    return result[STORAGE_KEYS.WORKSPACE_CACHE] || {};
  } catch (error) {
    console.error('[NicoBridge] Error getting workspace cache:', error);
    return {};
  }
}

export async function saveWorkspaceData(workspaceId, dataType, data) {
  try {
    const cache = await getWorkspaceCache();
    
    if (!cache[workspaceId]) {
      cache[workspaceId] = {};
    }
    
    cache[workspaceId][dataType] = {
      capturedAt: Date.now(),
      data
    };
    
    await chrome.storage.local.set({
      [STORAGE_KEYS.WORKSPACE_CACHE]: cache
    });
    
    console.log(`[NicoBridge] Saved ${dataType} for workspace ${workspaceId}`);
    return true;
  } catch (error) {
    console.error('[NicoBridge] Error saving workspace data:', error);
    return false;
  }
}

export async function getWorkspaceData(workspaceId) {
  try {
    const cache = await getWorkspaceCache();
    return cache[workspaceId] || null;
  } catch (error) {
    console.error('[NicoBridge] Error getting workspace data:', error);
    return null;
  }
}

export async function clearWorkspaceCache() {
  try {
    await chrome.storage.local.set({
      [STORAGE_KEYS.WORKSPACE_CACHE]: {}
    });
    return true;
  } catch (error) {
    console.error('[NicoBridge] Error clearing workspace cache:', error);
    return false;
  }
}
