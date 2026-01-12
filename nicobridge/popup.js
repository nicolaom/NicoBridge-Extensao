const STORAGE_KEYS = {
  LAST_CAPTURE: 'lastCapture',
  HISTORY: 'captureHistory'
};

const MAX_PREVIEW_SIZE = 2 * 1024 * 1024;

let currentCapture = null;
let history = [];

const elements = {
  emptyState: null,
  captureView: null,
  platformBadge: null,
  flowName: null,
  flowId: null,
  timestamp: null,
  btnCopy: null,
  btnDownload: null,
  btnRefresh: null,
  btnClear: null,
  jsonPreview: null,
  jsonSize: null,
  sizeWarning: null,
  historyList: null,
  toast: null
};

function init() {
  Object.keys(elements).forEach(key => {
    elements[key] = document.getElementById(key);
  });

  elements.btnCopy.addEventListener('click', copyJson);
  elements.btnDownload.addEventListener('click', downloadJson);
  elements.btnRefresh.addEventListener('click', loadData);
  elements.btnClear.addEventListener('click', clearHistory);

  loadData();
}

async function loadData() {
  try {
    const result = await chrome.storage.local.get([
      STORAGE_KEYS.LAST_CAPTURE,
      STORAGE_KEYS.HISTORY
    ]);

    currentCapture = result[STORAGE_KEYS.LAST_CAPTURE] || null;
    history = result[STORAGE_KEYS.HISTORY] || [];

    render();
  } catch (error) {
    console.error('[NicoBridge] Error loading data:', error);
    showToast('Erro ao carregar dados');
  }
}

function render() {
  if (!currentCapture) {
    elements.emptyState.style.display = 'block';
    elements.captureView.style.display = 'none';
    return;
  }

  elements.emptyState.style.display = 'none';
  elements.captureView.style.display = 'block';

  renderCapture(currentCapture);
  renderHistory();
}

function renderCapture(capture) {
  const platform = capture.source?.platform || 'unknown';
  const platformName = platform.charAt(0).toUpperCase() + platform.slice(1);
  
  elements.platformBadge.textContent = platformName;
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

function copyJson() {
  if (!currentCapture) return;

  try {
    const jsonStr = JSON.stringify(currentCapture, null, 2);
    navigator.clipboard.writeText(jsonStr);
    showToast('JSON copiado!');
  } catch (error) {
    console.error('[NicoBridge] Error copying:', error);
    showToast('Erro ao copiar');
  }
}

function downloadJson() {
  if (!currentCapture) return;

  try {
    const jsonStr = JSON.stringify(currentCapture, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    
    const platform = currentCapture.source?.platform || 'unknown';
    const flowId = currentCapture.flow?.id || 'unknown';
    const date = new Date(currentCapture.capturedAt);
    const dateStr = formatDateForFilename(date);
    
    const filename = `nicobridge_${platform}_${flowId}_${dateStr}.json`;
    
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
  if (!confirm('Limpar todo o histórico de capturas?')) return;

  try {
    await chrome.storage.local.set({
      [STORAGE_KEYS.LAST_CAPTURE]: null,
      [STORAGE_KEYS.HISTORY]: []
    });
    currentCapture = null;
    history = [];
    render();
    showToast('Histórico limpo!');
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
