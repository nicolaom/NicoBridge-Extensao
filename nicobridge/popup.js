const STORAGE_KEYS = {
  LAST_CAPTURE: 'lastCapture',
  HISTORY: 'captureHistory',
  WORKSPACE_CACHE: 'manychatWorkspaceCache',
  SETTINGS: 'nicobridgeSettings'
};

const DEFAULT_SETTINGS = {
  autoSendEnabled: true
};

let history = [];
let workspaceCache = {};
let settings = { ...DEFAULT_SETTINGS };
let selectedFlowIds = new Set();
let exportMode = 'single';
let selectedSingleFlowId = null;

const elements = {};

function init() {
  const elementIds = [
    'emptyState', 'mainView', 'btnClear', 'toast',
    'modeSingle', 'modeMultiple',
    'flowsStatusIcon', 'flowsStatusHint',
    'fieldsStatusIcon', 'fieldsStatusHint',
    'tagsStatusIcon', 'tagsStatusHint',
    'singleFlowSection', 'singleFlowSelect',
    'multiFlowSection', 'flowList', 'selectAll', 'selectedCount',
    'btnOpenNicoBridge', 'btnExportDownload', 'btnExportCopy',
    'btnSettings', 'settingsPanel', 'toggleAutoSend',
    'statusCard', 'statusHeader', 'statusHeaderText'
  ];
  
  elementIds.forEach(id => {
    elements[id] = document.getElementById(id);
  });

  elements.modeSingle.addEventListener('click', () => setExportMode('single'));
  elements.modeMultiple.addEventListener('click', () => setExportMode('multiple'));
  elements.selectAll.addEventListener('change', handleSelectAll);
  elements.singleFlowSelect.addEventListener('change', handleSingleFlowChange);
  elements.btnOpenNicoBridge.addEventListener('click', openNicoBridge);
  elements.btnExportDownload.addEventListener('click', exportDownload);
  elements.btnExportCopy.addEventListener('click', exportCopy);
  elements.btnClear.addEventListener('click', clearAll);
  elements.btnSettings.addEventListener('click', toggleSettingsPanel);
  elements.toggleAutoSend.addEventListener('change', handleAutoSendToggle);

  document.getElementById('statusHeader').addEventListener('click', toggleStatusCard);

  loadData();
}

function toggleStatusCard() {
  const card = elements.statusCard;
  if (card.classList.contains('collapsible')) {
    card.classList.toggle('collapsed');
  }
}

function toggleSettingsPanel() {
  elements.settingsPanel.classList.toggle('show');
}

async function handleAutoSendToggle(e) {
  settings.autoSendEnabled = e.target.checked;
  await saveSettings();
  updateNicoBridgeButton();
}

function updateNicoBridgeButton() {
  elements.btnOpenNicoBridge.disabled = !settings.autoSendEnabled;
  elements.btnOpenNicoBridge.title = settings.autoSendEnabled 
    ? 'Abrir NicoBridge para migrar flows' 
    : 'Habilite o envio automático nas configurações';
}

function openNicoBridge() {
  if (!settings.autoSendEnabled) return;
  chrome.tabs.create({ url: 'https://nicobridge.nicochat.com/?source=extension' });
}

async function saveSettings() {
  try {
    await chrome.storage.local.set({ [STORAGE_KEYS.SETTINGS]: settings });
  } catch (error) {
    console.error('[NicoBridge] Error saving settings:', error);
  }
}

async function loadData() {
  try {
    const result = await chrome.storage.local.get([
      STORAGE_KEYS.LAST_CAPTURE,
      STORAGE_KEYS.HISTORY,
      STORAGE_KEYS.WORKSPACE_CACHE,
      STORAGE_KEYS.SETTINGS
    ]);

    history = result[STORAGE_KEYS.HISTORY] || [];
    workspaceCache = result[STORAGE_KEYS.WORKSPACE_CACHE] || {};
    settings = { ...DEFAULT_SETTINGS, ...(result[STORAGE_KEYS.SETTINGS] || {}) };
    
    elements.toggleAutoSend.checked = settings.autoSendEnabled;
    updateNicoBridgeButton();
    
    selectedFlowIds = new Set(history.filter(item => item.flow?.id).map(item => item.flow.id));
    selectedSingleFlowId = history[0]?.flow?.id || null;

    render();
  } catch (error) {
    console.error('[NicoBridge] Error loading data:', error);
    showToast('Erro ao carregar dados');
  }
}

function setExportMode(mode) {
  exportMode = mode;
  elements.modeSingle.classList.toggle('active', mode === 'single');
  elements.modeMultiple.classList.toggle('active', mode === 'multiple');
  elements.singleFlowSection.style.display = mode === 'single' ? 'block' : 'none';
  elements.multiFlowSection.style.display = mode === 'multiple' ? 'block' : 'none';
}

function render() {
  if (history.length === 0) {
    elements.emptyState.style.display = 'block';
    elements.mainView.style.display = 'none';
    return;
  }

  elements.emptyState.style.display = 'none';
  elements.mainView.style.display = 'block';

  renderStatus();
  renderSingleFlowSelect();
  renderMultiFlowList();
  updateSelectedCount();
}

function renderStatus() {
  const flowCount = history.length;
  elements.flowsStatusHint.textContent = `${flowCount} capturado${flowCount !== 1 ? 's' : ''}`;
  elements.flowsStatusIcon.className = 'status-icon ' + (flowCount > 0 ? 'ok' : 'pending');
  elements.flowsStatusIcon.textContent = flowCount > 0 ? '✓' : '!';

  const platforms = [...new Set(history.map(f => f.source?.platform).filter(Boolean))];
  const hasBotConversa = platforms.includes('botconversa');
  const hasManyChat = platforms.includes('manychat');

  const workspaceIds = [...new Set(history.map(f => f.source?.workspaceId).filter(Boolean))];
  const manychatWsIds = history
    .filter(f => f.source?.platform === 'manychat' && f.source?.workspaceId)
    .map(f => f.source.workspaceId);
  const currentWsId = manychatWsIds[0];
  const wsData = currentWsId ? (workspaceCache[currentWsId] || {}) : {};

  const hasFields = !!wsData.availableFields;
  const botConversaFieldsIncluded = hasBotConversa && !hasManyChat;
  const fieldsOk = hasFields || botConversaFieldsIncluded;
  elements.fieldsStatusIcon.className = 'status-icon ' + (fieldsOk ? 'ok' : 'pending');
  elements.fieldsStatusIcon.textContent = fieldsOk ? '✓' : '!';
  elements.fieldsStatusHint.textContent = hasFields ? 'Carregado' : (botConversaFieldsIncluded ? 'Incluído' : 'Atualize (F5)');

  const hasTags = !!wsData.tags;
  const botConversaTagsIncluded = hasBotConversa && !hasManyChat;
  const tagsOk = hasTags || botConversaTagsIncluded;
  elements.tagsStatusIcon.className = 'status-icon ' + (tagsOk ? 'ok' : 'pending');
  elements.tagsStatusIcon.textContent = tagsOk ? '✓' : '!';
  elements.tagsStatusHint.textContent = hasTags ? 'Carregado' : (botConversaTagsIncluded ? 'Incluído' : 'Atualize (F5)');

  const allOk = flowCount > 0 && fieldsOk && tagsOk;
  
  if (allOk) {
    elements.statusCard.classList.add('collapsible', 'collapsed');
    elements.statusHeaderText.innerHTML = `<span class="check">✓</span> ${flowCount} flow${flowCount !== 1 ? 's' : ''} capturado${flowCount !== 1 ? 's' : ''}`;
  } else {
    elements.statusCard.classList.remove('collapsible', 'collapsed');
  }
}

function renderSingleFlowSelect() {
  elements.singleFlowSelect.innerHTML = '';
  
  history.forEach(item => {
    const flowId = item.flow?.id;
    if (!flowId) return;
    
    const option = document.createElement('option');
    option.value = flowId;
    option.textContent = item.flow?.name || 'Sem nome';
    option.selected = flowId === selectedSingleFlowId;
    elements.singleFlowSelect.appendChild(option);
  });
}

function renderMultiFlowList() {
  elements.flowList.innerHTML = '';

  if (history.length === 0) {
    elements.flowList.innerHTML = '<div class="no-flows">Nenhum flow capturado</div>';
    return;
  }

  history.forEach(item => {
    const flowId = item.flow?.id;
    if (!flowId) return;

    const div = document.createElement('div');
    div.className = 'flow-item';
    
    const date = new Date(item.capturedAt);
    const isSelected = selectedFlowIds.has(flowId);
    
    div.innerHTML = `
      <input type="checkbox" data-flow-id="${flowId}" ${isSelected ? 'checked' : ''}>
      <div class="flow-item-info">
        <div class="flow-item-name">${item.flow?.name || 'Sem nome'}</div>
        <div class="flow-item-meta">${formatDate(date)}</div>
      </div>
    `;

    const checkbox = div.querySelector('input[type="checkbox"]');
    checkbox.addEventListener('change', (e) => {
      e.stopPropagation();
      if (e.target.checked) {
        selectedFlowIds.add(flowId);
      } else {
        selectedFlowIds.delete(flowId);
      }
      updateSelectedCount();
      updateSelectAllState();
    });

    div.addEventListener('click', (e) => {
      if (e.target.type !== 'checkbox') {
        checkbox.checked = !checkbox.checked;
        checkbox.dispatchEvent(new Event('change'));
      }
    });

    elements.flowList.appendChild(div);
  });

  updateSelectAllState();
}

function updateSelectedCount() {
  const count = selectedFlowIds.size;
  elements.selectedCount.textContent = `${count} selecionado${count !== 1 ? 's' : ''}`;
}

function updateSelectAllState() {
  const totalFlows = history.filter(item => item.flow?.id).length;
  elements.selectAll.checked = selectedFlowIds.size === totalFlows;
  elements.selectAll.indeterminate = selectedFlowIds.size > 0 && selectedFlowIds.size < totalFlows;
}

function handleSelectAll(e) {
  if (e.target.checked) {
    history.forEach(item => {
      if (item.flow?.id) selectedFlowIds.add(item.flow.id);
    });
  } else {
    selectedFlowIds.clear();
  }
  renderMultiFlowList();
  updateSelectedCount();
}

function handleSingleFlowChange(e) {
  selectedSingleFlowId = e.target.value;
}

function buildExportBundle() {
  let flowsToExport = [];
  
  if (exportMode === 'single') {
    const flow = history.find(item => item.flow?.id === selectedSingleFlowId);
    if (flow) flowsToExport = [flow];
  } else {
    flowsToExport = history.filter(item => item.flow?.id && selectedFlowIds.has(item.flow.id));
  }

  if (flowsToExport.length === 0) return null;

  const workspaceIds = [...new Set(flowsToExport.map(f => f.source?.workspaceId).filter(Boolean))];
  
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

  return {
    version: 'nicobridge.bulk.v1',
    exportedAt: Date.now(),
    totalFlows: flowsToExport.length,
    workspaces: workspacesData,
    flows: flowsToExport.map(item => ({
      flowId: item.flow?.id || null,
      flowName: item.flow?.name || null,
      capturedAt: item.capturedAt,
      workspaceId: item.source?.workspaceId || null,
      platform: item.source?.platform || 'unknown',
      data: item.data
    }))
  };
}

function exportDownload() {
  const bundle = buildExportBundle();
  if (!bundle) {
    showToast('Selecione pelo menos um flow');
    return;
  }

  try {
    const jsonStr = JSON.stringify(bundle, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const date = new Date();
    const dateStr = formatDateForFilename(date);
    const count = bundle.totalFlows;
    const filename = count === 1 
      ? `nicobridge_${bundle.flows[0].flowName || 'flow'}_${dateStr}.json`
      : `nicobridge_${count}flows_${dateStr}.json`;
    
    const a = document.createElement('a');
    a.href = url;
    a.download = filename.replace(/[^a-zA-Z0-9_\-\.]/g, '_');
    a.click();
    
    URL.revokeObjectURL(url);
    showToast('Download iniciado!');
  } catch (error) {
    console.error('[NicoBridge] Error downloading:', error);
    showToast('Erro ao baixar');
  }
}

function exportCopy() {
  const bundle = buildExportBundle();
  if (!bundle) {
    showToast('Selecione pelo menos um flow');
    return;
  }

  try {
    const jsonStr = JSON.stringify(bundle, null, 2);
    navigator.clipboard.writeText(jsonStr);
    const count = bundle.totalFlows;
    showToast(`${count} flow${count !== 1 ? 's' : ''} copiado${count !== 1 ? 's' : ''}!`);
  } catch (error) {
    console.error('[NicoBridge] Error copying:', error);
    showToast('Erro ao copiar');
  }
}

async function clearAll() {
  if (!confirm('Limpar todos os dados capturados?')) return;

  try {
    await chrome.storage.local.set({
      [STORAGE_KEYS.LAST_CAPTURE]: null,
      [STORAGE_KEYS.HISTORY]: [],
      [STORAGE_KEYS.WORKSPACE_CACHE]: {}
    });
    history = [];
    workspaceCache = {};
    selectedFlowIds.clear();
    render();
    showToast('Dados limpos!');
  } catch (error) {
    console.error('[NicoBridge] Error clearing:', error);
    showToast('Erro ao limpar');
  }
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add('show');
  setTimeout(() => elements.toast.classList.remove('show'), 2000);
}

function formatDate(date) {
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function formatDateForFilename(date) {
  const pad = n => n.toString().padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}`;
}

document.addEventListener('DOMContentLoaded', init);
