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
      return requestUrl.includes('/flow/getFlowData') ||
             requestUrl.includes('/subscribers/availableFields') ||
             requestUrl.includes('/tags/list');
    } catch {
      return false;
    }
  },

  classifyRequest(requestUrl) {
    if (requestUrl.includes('/flow/getFlowData')) {
      return 'flow';
    }
    if (requestUrl.includes('/subscribers/availableFields')) {
      return 'availableFields';
    }
    if (requestUrl.includes('/tags/list')) {
      return 'tags';
    }
    return null;
  },

  extractWorkspaceId(pageUrl, requestUrl) {
    try {
      const pageUrlObj = new URL(pageUrl);
      const pathParts = pageUrlObj.pathname.split('/').filter(Boolean);
      if (pathParts.length > 0 && pathParts[0].length > 0) {
        return pathParts[0];
      }
    } catch {
    }

    try {
      const requestUrlObj = new URL(requestUrl);
      const pathParts = requestUrlObj.pathname.split('/').filter(Boolean);
      if (pathParts.length > 0 && pathParts[0].length > 0) {
        return pathParts[0];
      }
    } catch {
    }

    return null;
  },

  parseCapture({ pageUrl, requestUrl, payload }) {
    try {
      const requestType = this.classifyRequest(requestUrl);
      const workspaceId = this.extractWorkspaceId(pageUrl, requestUrl);

      if (requestType === 'flow') {
        return this.parseFlowCapture({ pageUrl, requestUrl, payload, workspaceId });
      }

      if (requestType === 'availableFields') {
        return {
          platform: this.id,
          kind: 'manychat.availableFields',
          host: 'app.manychat.com',
          workspaceId,
          raw: payload
        };
      }

      if (requestType === 'tags') {
        return {
          platform: this.id,
          kind: 'manychat.tags',
          host: 'app.manychat.com',
          workspaceId,
          raw: payload
        };
      }

      return null;
    } catch (error) {
      console.error('[NicoBridge] ManyChat parseCapture error:', error);
      return null;
    }
  },

  parseFlowCapture({ pageUrl, requestUrl, payload, workspaceId }) {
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
      kind: 'manychat.flow',
      host: 'app.manychat.com',
      workspaceId,
      flowId: flowId || 'unknown',
      flowName: flowName || 'Untitled',
      pageId,
      raw: payload
    };
  }
};

export default ManyChatAdapter;
