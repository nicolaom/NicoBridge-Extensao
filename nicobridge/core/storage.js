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
    history.unshift(capture);
    if (history.length > MAX_HISTORY_SIZE) {
      history.pop();
    }
    await chrome.storage.local.set({
      [STORAGE_KEYS.LAST_CAPTURE]: capture,
      [STORAGE_KEYS.HISTORY]: history
    });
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
