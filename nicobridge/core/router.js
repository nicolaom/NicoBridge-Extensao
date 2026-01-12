import adapters from '../adapters/index.js';

export function findAdapterByHost(hostname) {
  for (const adapter of adapters) {
    if (adapter.matches.some(pattern => hostname.includes(pattern))) {
      return adapter;
    }
  }
  return null;
}

export function findAdapterById(id) {
  return adapters.find(adapter => adapter.id === id) || null;
}

export function getAllAdapters() {
  return adapters;
}
