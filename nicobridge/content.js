(function() {
  'use strict';

  const MESSAGE_TYPE = '__NB_CAPTURE__';

  function isNicoBridgePage() {
    const url = window.location.href;
    return url.includes('nicobridge.nicochat.com') || url.includes('localhost:5000');
  }

  function isPlatformPage() {
    const hostname = window.location.hostname;
    return hostname.includes('manychat.com') ||
           hostname.includes('botconversa.com.br') ||
           hostname.includes('chatpro.digital');
  }

  function injectScript() {
    try {
      const script = document.createElement('script');
      script.src = chrome.runtime.getURL('inject.js');
      script.onload = function() {
        this.remove();
      };
      (document.head || document.documentElement).appendChild(script);
    } catch (error) {
      console.error('[NicoBridge] Error injecting script:', error);
    }
  }

  if (isNicoBridgePage()) {
    async function getSettings() {
      try {
        const result = await chrome.storage.local.get('nicobridgeSettings');
        return result.nicobridgeSettings || { autoSendEnabled: true };
      } catch {
        return { autoSendEnabled: true };
      }
    }

    async function sendReadyMessage() {
      const settings = await getSettings();
      window.postMessage({
        type: 'NICOBRIDGE_EXTENSION_READY',
        payload: { 
          version: chrome.runtime.getManifest().version,
          autoSendEnabled: settings.autoSendEnabled
        }
      }, '*');
    }

    sendReadyMessage();
    console.log('[NicoBridge] Extension ready message sent to NicoBridge app');

    window.addEventListener('message', async function(event) {
      if (event.source !== window) return;
      
      if (event.data && event.data.type === 'NICOBRIDGE_REQUEST_STATUS') {
        await sendReadyMessage();
        console.log('[NicoBridge] Re-sent READY in response to status request');
      }

      if (event.data && event.data.type === 'NICOBRIDGE_REQUEST_FLOWS') {
        const settings = await getSettings();
        if (!settings.autoSendEnabled) {
          console.log('[NicoBridge] Auto-send disabled, ignoring flow request');
          window.postMessage({
            type: 'NICOBRIDGE_FLOWS',
            payload: { disabled: true, reason: 'autoSendDisabled' }
          }, '*');
          return;
        }
        
        console.log('[NicoBridge] Flows requested by app');
        chrome.runtime.sendMessage({ action: 'GET_CAPTURED_FLOWS' }, (response) => {
          if (response && response.bulkData) {
            window.postMessage({
              type: 'NICOBRIDGE_FLOWS',
              payload: response.bulkData
            }, '*');
            console.log('[NicoBridge] Flows sent to app');
          }
        });
      }
    });
  }

  if (isPlatformPage()) {
    window.addEventListener('message', function(event) {
      if (event.source !== window) return;
      if (!event.data || event.data.type !== MESSAGE_TYPE) return;

      try {
        chrome.runtime.sendMessage({
          type: MESSAGE_TYPE,
          pageUrl: window.location.href,
          requestUrl: event.data.requestUrl,
          payload: event.data.payload
        });
      } catch (error) {
        console.error('[NicoBridge] Error forwarding message:', error);
      }
    });

    injectScript();
    console.log('[NicoBridge] Content script loaded (platform mode)');
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'SEND_FLOWS_TO_PAGE') {
      if (isNicoBridgePage()) {
        window.postMessage({
          type: 'NICOBRIDGE_FLOWS',
          payload: message.bulkData
        }, '*');
        sendResponse({ success: true });
        console.log('[NicoBridge] Flows sent to NicoBridge app');
      } else {
        sendResponse({ success: false, error: 'Not on NicoBridge page' });
      }
    }
    return true;
  });
})();
