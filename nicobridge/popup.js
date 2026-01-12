const STORAGE_KEYS = {
  LAST_CAPTURE: 'lastCapture',
  HISTORY: 'captureHistory',
  WORKSPACE_CACHE: 'manychatWorkspaceCache'
};

const MAX_PREVIEW_SIZE = 2 * 1024 * 1024;

let currentCapture = null;
let history = [];
let workspaceCache = {};
let selectedFlowIds = new Set();

const elements = {};

function init() {
  const elementIds = [
    'emptyState', 'captureView', 'platformBadge', 'workspaceBadge',
    'flowName', 'flowId', 'timestamp', 'btnCopy', 'btnDownload',
    'btnRefresh', 'btnClear', 'jsonPreview', 'jsonSize', 'sizeWarning',
    'historyList', 'toast', 'workspaceCacheSection', 'fieldsStatus',
    'fieldsTime', 'fieldsActions', 'tagsStatus', 'tagsTime', 'tagsActions',
    'btnCopyFields', 'btnDownloadFields', 'btnCopyTags', 'btnDownloadTags',
    'bulkExportSection', 'bulkFlowList', 'selectAll', 'bulkCount',
    'btnBulkCopy', 'btnBulkDownload'
  ];
  
  elementIds.forEach(id => {
    elements[id] = document.getElementById(id);
  });

  elements.btnCopy.addEventListener('click', copyFlowJson);
  elements.btnDownload.addEventListener('click', downloadFlowJson);
  elements.btnRefresh.addEventListener('click', loadData);
  elements.btnClear.addEventListener('click', clearHistory);
  
  elements.btnCopyFields.addEventListener('click', () => copyWorkspaceData('availableFields'));
  elements.btnDownloadFields.addEventListener('click', () => downloadWorkspaceData('availableFields'));
  elements.btnCopyTags.addEventListener('click', () => copyWorkspaceData('tags'));
  elements.btnDownloadTags.addEventListener('click', () => downloadWorkspaceData('tags'));
  
  elements.selectAll.addEventListener('change', handleSelectAll);
  elements.btnBulkCopy.addEventListener('click', bulkCopy);
  elements.btnBulkDownload.addEventListener('click', bulkDownload);

  loadData();
}

async function loadData() {
  try {
    const result = await chrome.storage.local.get([
      STORAGE_KEYS.LAST_CAPTURE,
      STORAGE_KEYS.HISTORY,
      STORAGE_KEYS.WORKSPACE_CACHE
    ]);

    currentCapture = result[STORAGE_KEYS.LAST_CAPTURE] || null;
    history = result[STORAGE_KEYS.HISTORY] || [];
    workspaceCache = result[STORAGE_KEYS.WORKSPACE_CACHE] || {};
    
    selectedFlowIds = new Set(history.filter(item => item.flow?.id).map(item => item.flow.id));

    render();
  } catch (error) {
    console.error('[NicoBridge] Error loading data:', error);
    showToast('Erro ao carregar dados');
  }
}

function render() {
  if (!currentCapture && history.length === 0) {
    elements.emptyState.style.display = 'block';
    elements.captureView.style.display = 'none';
    return;
  }

  elements.emptyState.style.display = 'none';
  elements.captureView.style.display = 'block';

  if (currentCapture) {
    renderCapture(currentCapture);
    renderWorkspaceCache();
  }
  renderBulkExport();
  renderHistory();
}

function renderCapture(capture) {
  const platform = capture.source?.platform || 'unknown';
  const platformName = platform.charAt(0).toUpperCase() + platform.slice(1);
  const workspaceId = capture.source?.workspaceId;
  
  elements.platformBadge.textContent = platformName;
  
  if (workspaceId) {
    elements.workspaceBadge.style.display = 'inline';
    elements.workspaceBadge.textContent = `Workspace: ${workspaceId}`;
  } else {
    elements.workspaceBadge.style.display = 'none';
  }
  
  elements.flowName.textContent = capture.flow?.name || 'Untitled';
  elements.flowId.textContent = `ID: ${capture.flow?.id || 'unknown'}`;
  
  const date = new Date(capture.capturedAt);
  elements.timestamp.textContent = `Capturado em: ${formatDate(date)}`;

  const jsonStr = JSON.stringify(capture.data, null, 2);
  const size = new Blob([jsonStr]).size;
  
  elements.jsonSize.textContent = formatSize(size);

  if (size > MAX_PREVIEW_SIZE) {
    elements.sizeWarning.style.display = 'block';
    elements.jsonPreview.textContent = jsonStr.substring(0, 50000) + '\n\n... (truncado)';
  } else {
    elements.sizeWarning.style.display = 'none';
    elements.jsonPreview.textContent = jsonStr;
  }
}

function renderWorkspaceCache() {
  const workspaceId = currentCapture?.source?.workspaceId;
  
  if (!workspaceId) {
    elements.workspaceCacheSection.style.display = 'none';
    return;
  }

  elements.workspaceCacheSection.style.display = 'block';
  const wsData = workspaceCache[workspaceId] || {};

  if (wsData.availableFields) {
    elements.fieldsStatus.textContent = 'Carregado';
    elements.fieldsStatus.className = 'cache-status loaded';
    elements.fieldsTime.textContent = `Capturado: ${formatDate(new Date(wsData.availableFields.capturedAt))}`;
    elements.fieldsActions.style.display = 'flex';
  } else {
    elements.fieldsStatus.textContent = 'Não carregado';
    elements.fieldsStatus.className = 'cache-status not-loaded';
    elements.fieldsTime.textContent = 'Navegue pelo ManyChat para capturar';
    elements.fieldsActions.style.display = 'none';
  }

  if (wsData.tags) {
    elements.tagsStatus.textContent = 'Carregado';
    elements.tagsStatus.className = 'cache-status loaded';
    elements.tagsTime.textContent = `Capturado: ${formatDate(new Date(wsData.tags.capturedAt))}`;
    elements.tagsActions.style.display = 'flex';
  } else {
    elements.tagsStatus.textContent = 'Não carregado';
    elements.tagsStatus.className = 'cache-status not-loaded';
    elements.tagsTime.textContent = 'Navegue pelo ManyChat para capturar';
    elements.tagsActions.style.display = 'none';
  }
}

function renderBulkExport() {
  if (history.length === 0) {
    elements.bulkExportSection.style.display = 'none';
    return;
  }

  elements.bulkExportSection.style.display = 'block';
  elements.bulkFlowList.innerHTML = '';

  history.forEach((item) => {
    const flowId = item.flow?.id;
    if (!flowId) return;

    const div = document.createElement('div');
    div.className = 'bulk-flow-item';
    
    const date = new Date(item.capturedAt);
    const isSelected = selectedFlowIds.has(flowId);
    
    div.innerHTML = `
      <input type="checkbox" data-flow-id="${flowId}" ${isSelected ? 'checked' : ''}>
      <div class="bulk-flow-info">
        <div class="bulk-flow-name">${item.flow?.name || 'Untitled'}</div>
        <div class="bulk-flow-meta">
          <span>${item.source?.platform || 'unknown'}</span>
          <span>${formatDate(date)}</span>
        </div>
      </div>
    `;

    const checkbox = div.querySelector('input[type="checkbox"]');
    checkbox.addEventListener('change', (e) => {
      if (e.target.checked) {
        selectedFlowIds.add(flowId);
      } else {
        selectedFlowIds.delete(flowId);
      }
      updateBulkCount();
      updateSelectAllState();
    });

    elements.bulkFlowList.appendChild(div);
  });

  updateBulkCount();
  updateSelectAllState();
}

function updateBulkCount() {
  const count = selectedFlowIds.size;
  elements.bulkCount.textContent = `${count} selecionado${count !== 1 ? 's' : ''}`;
}

function updateSelectAllState() {
  const totalFlows = history.filter(item => item.flow?.id).length;
  elements.selectAll.checked = selectedFlowIds.size === totalFlows;
  elements.selectAll.indeterminate = selectedFlowIds.size > 0 && selectedFlowIds.size < totalFlows;
}

function handleSelectAll(e) {
  if (e.target.checked) {
    history.forEach(item => {
      if (item.flow?.id) {
        selectedFlowIds.add(item.flow.id);
      }
    });
  } else {
    selectedFlowIds.clear();
  }
  renderBulkExport();
}

function renderHistory() {
  elements.historyList.innerHTML = '';

  if (history.length === 0) {
    elements.historyList.innerHTML = '<div style="padding: 16px; text-align: center; color: #999; font-size: 13px;">Nenhum histórico</div>';
    return;
  }

  history.forEach((item, index) => {
    const div = document.createElement('div');
    div.className = 'history-item' + (item.capturedAt === currentCapture?.capturedAt ? ' active' : '');
    
    const date = new Date(item.capturedAt);
    
    div.innerHTML = `
      <div class="info">
        <div class="platform">${item.source?.platform || 'unknown'}</div>
        <div class="name">${item.flow?.name || 'Untitled'}</div>
      </div>
      <div class="time">${formatTime(date)}</div>
    `;

    div.addEventListener('click', () => {
      currentCapture = item;
      render();
    });

    elements.historyList.appendChild(div);
  });
}

function buildUnifiedBundle() {
  if (!currentCapture) return null;

  const workspaceId = currentCapture.source?.workspaceId;
  const wsData = workspaceId ? (workspaceCache[workspaceId] || {}) : {};

  const bundle = {
    version: 'nicobridge.bundle.v1',
    exportedAt: Date.now(),
    workspace: {
      id: workspaceId || null,
      platform: currentCapture.source?.platform || 'unknown'
    },
    captures: {
      flow: {
        status: 'captured',
        capturedAt: currentCapture.capturedAt,
        flowId: currentCapture.flow?.id || null,
        flowName: currentCapture.flow?.name || null,
        requestUrl: currentCapture.source?.requestUrl || null,
        data: currentCapture.data
      },
      availableFields: wsData.availableFields ? {
        status: 'captured',
        capturedAt: wsData.availableFields.capturedAt,
        data: wsData.availableFields.data
      } : {
        status: 'missing',
        capturedAt: null,
        data: null
      },
      tags: wsData.tags ? {
        status: 'captured',
        capturedAt: wsData.tags.capturedAt,
        data: wsData.tags.data
      } : {
        status: 'missing',
        capturedAt: null,
        data: null
      }
    }
  };

  return bundle;
}

function copyFlowJson() {
  if (!currentCapture) return;

  try {
    const bundle = buildUnifiedBundle();
    const jsonStr = JSON.stringify(bundle, null, 2);
    navigator.clipboard.writeText(jsonStr);
    showToast('JSON completo copiado!');
  } catch (error) {
    console.error('[NicoBridge] Error copying:', error);
    showToast('Erro ao copiar');
  }
}

function downloadFlowJson() {
  if (!currentCapture) return;

  try {
    const bundle = buildUnifiedBundle();
    const jsonStr = JSON.stringify(bundle, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const platform = currentCapture.source?.platform || 'unknown';
    const flowId = currentCapture.flow?.id || 'unknown';
    const date = new Date();
    const dateStr = formatDateForFilename(date);
    
    const filename = `nicobridge_${platform}_bundle_${flowId}_${dateStr}.json`;
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    
    URL.revokeObjectURL(url);
    showToast('Download iniciado!');
  } catch (error) {
    console.error('[NicoBridge] Error downloading:', error);
    showToast('Erro ao baixar');
  }
}

function buildBulkBundle() {
  const selectedFlows = history.filter(item => item.flow?.id && selectedFlowIds.has(item.flow.id));
  
  if (selectedFlows.length === 0) return null;

  const workspaceIds = [...new Set(selectedFlows.map(f => f.source?.workspaceId).filter(Boolean))];
  
  const workspacesData = {};
  workspaceIds.forEach(wsId => {
    const wsData = workspaceCache[wsId] || {};
    workspacesData[wsId] = {
      availableFields: wsData.availableFields ? {
        status: 'captured',
        capturedAt: wsData.availableFields.capturedAt,
        data: wsData.availableFields.data
      } : {
        status: 'missing',
        capturedAt: null,
        data: null
      },
      tags: wsData.tags ? {
        status: 'captured',
        capturedAt: wsData.tags.capturedAt,
        data: wsData.tags.data
      } : {
        status: 'missing',
        capturedAt: null,
        data: null
      }
    };
  });

  const bundle = {
    version: 'nicobridge.bulk.v1',
    exportedAt: Date.now(),
    totalFlows: selectedFlows.length,
    workspaces: workspacesData,
    flows: selectedFlows.map(item => ({
      flowId: item.flow?.id || null,
      flowName: item.flow?.name || null,
      capturedAt: item.capturedAt,
      workspaceId: item.source?.workspaceId || null,
      platform: item.source?.platform || 'unknown',
      requestUrl: item.source?.requestUrl || null,
      data: item.data
    }))
  };

  return bundle;
}

function bulkCopy() {
  if (selectedFlowIds.size === 0) {
    showToast('Selecione pelo menos um flow');
    return;
  }

  try {
    const bundle = buildBulkBundle();
    const jsonStr = JSON.stringify(bundle, null, 2);
    navigator.clipboard.writeText(jsonStr);
    showToast(`${selectedFlowIds.size} flow(s) copiado(s)!`);
  } catch (error) {
    console.error('[NicoBridge] Error copying bulk:', error);
    showToast('Erro ao copiar');
  }
}

function bulkDownload() {
  if (selectedFlowIds.size === 0) {
    showToast('Selecione pelo menos um flow');
    return;
  }

  try {
    const bundle = buildBulkBundle();
    const jsonStr = JSON.stringify(bundle, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const date = new Date();
    const dateStr = formatDateForFilename(date);
    
    const filename = `nicobridge_bulk_${selectedFlowIds.size}flows_${dateStr}.json`;
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    
    URL.revokeObjectURL(url);
    showToast('Download iniciado!');
  } catch (error) {
    console.error('[NicoBridge] Error downloading bulk:', error);
    showToast('Erro ao baixar');
  }
}

function copyWorkspaceData(dataType) {
  const workspaceId = currentCapture?.source?.workspaceId;
  if (!workspaceId) return;

  const wsData = workspaceCache[workspaceId];
  if (!wsData || !wsData[dataType]) return;

  try {
    const jsonStr = JSON.stringify(wsData[dataType].data, null, 2);
    navigator.clipboard.writeText(jsonStr);
    showToast(`${dataType === 'availableFields' ? 'Available Fields' : 'Tags'} copiado!`);
  } catch (error) {
    console.error('[NicoBridge] Error copying:', error);
    showToast('Erro ao copiar');
  }
}

function downloadWorkspaceData(dataType) {
  const workspaceId = currentCapture?.source?.workspaceId;
  if (!workspaceId) return;

  const wsData = workspaceCache[workspaceId];
  if (!wsData || !wsData[dataType]) return;

  try {
    const jsonStr = JSON.stringify(wsData[dataType].data, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const date = new Date(wsData[dataType].capturedAt);
    const dateStr = formatDateForFilename(date);
    
    const filename = `nicobridge_manychat_${dataType}_${workspaceId}_${dateStr}.json`;
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    
    URL.revokeObjectURL(url);
    showToast('Download iniciado!');
  } catch (error) {
    console.error('[NicoBridge] Error downloading:', error);
    showToast('Erro ao baixar');
  }
}

async function clearHistory() {
  if (!confirm('Limpar todo o histórico de capturas e cache de workspaces?')) return;

  try {
    await chrome.storage.local.set({
      [STORAGE_KEYS.LAST_CAPTURE]: null,
      [STORAGE_KEYS.HISTORY]: [],
      [STORAGE_KEYS.WORKSPACE_CACHE]: {}
    });
    currentCapture = null;
    history = [];
    workspaceCache = {};
    render();
    showToast('Histórico e cache limpos!');
  } catch (error) {
    console.error('[NicoBridge] Error clearing:', error);
    showToast('Erro ao limpar');
  }
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('show');
  setTimeout(() => {
    elements.toast.classList.remove('show');
  }, 2000);
}

function formatDate(date) {
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatTime(date) {
  return date.toLocaleString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatDateForFilename(date) {
  const pad = n => n.toString().padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function formatSize(bytes) {
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

document.addEventListener('DOMContentLoaded', init);
