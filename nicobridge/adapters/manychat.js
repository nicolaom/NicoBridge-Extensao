const ManyChatAdapter = {
  id: 'manychat',
  name: 'ManyChat',
  matches: ['app.manychat.com'],

  isFlowPage(pageUrl) {
    try {
      const url = new URL(pageUrl);
      return url.pathname.includes('/cms/files/') || 
             url.pathname.includes('/flow/') ||
             url.pathname.includes('/edit');
    } catch {
      return false;
    }
  },

  isTargetRequest(requestUrl, method, headers) {
    try {
      return requestUrl.includes('/flow/getFlowData');
    } catch {
      return false;
    }
  },

  parseCapture({ pageUrl, requestUrl, payload }) {
    try {
      let flowId = null;
      let flowName = null;
      let pageId = null;

      if (payload && payload.flow) {
        flowId = payload.flow.ns || null;
        flowName = payload.flow.name || null;
        pageId = payload.flow.page_id || null;
      }

      if (!flowId) {
        try {
          const url = new URL(requestUrl);
          flowId = url.searchParams.get('ns');
        } catch {
        }
      }

      if (!flowId) {
        try {
          const pathMatch = requestUrl.match(/\/([^/]+)\/flow\/getFlowData/);
          if (pathMatch) {
            pageId = pathMatch[1];
          }
        } catch {
        }
      }

      return {
        platform: this.id,
        host: 'app.manychat.com',
        flowId: flowId || 'unknown',
        flowName: flowName || 'Untitled',
        pageId,
        raw: payload
      };
    } catch (error) {
      console.error('[NicoBridge] ManyChat parseCapture error:', error);
      return {
        platform: this.id,
        host: 'app.manychat.com',
        flowId: 'unknown',
        flowName: 'Untitled',
        pageId: null,
        raw: payload
      };
    }
  }
};

export default ManyChatAdapter;
