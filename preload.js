/**
 * Wicked RP — preload script (Production v2.1)
 * Securely exposes IPC methods to the renderer via contextBridge.
 */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('wickedRP', {
  // Settings
  getStoredSettings: () => ipcRenderer.invoke('get-stored-settings'),
  saveSettings: (settings) => ipcRenderer.invoke('save-settings', settings),

  // Presence
  setPresence: (activity) => ipcRenderer.invoke('set-presence', activity),
  clearPresence: () => ipcRenderer.invoke('clear-presence'),
  connectDiscord: (options) => ipcRenderer.invoke('connect-discord', options),
  disconnectDiscord: (discordType) => ipcRenderer.invoke('disconnect-discord', discordType),
  getDiscordInstances: () => ipcRenderer.invoke('get-discord-instances'),
  getConnectedInstances: () => ipcRenderer.invoke('get-connected-instances'),
  saveSelectedDiscordType: (discordType) => ipcRenderer.invoke('save-selected-discord-type', discordType),
  switchDiscordAccount: (discordType) => ipcRenderer.invoke('switch-discord-account', discordType),
  presenceHealth: () => ipcRenderer.invoke('presence-health'),
  assignAccountProfile: (opts) => ipcRenderer.invoke('assign-account-profile', opts),
  getAccountSync: () => ipcRenderer.invoke('get-account-sync'),
  setSelectedAccounts: (opts) => ipcRenderer.invoke('set-selected-accounts', opts),
  resyncAccounts: () => ipcRenderer.invoke('resync-accounts'),
  clearAccountPresence: (discordType) => ipcRenderer.invoke('clear-account-presence', discordType),
  applyAccountPresence: (opts) => ipcRenderer.invoke('apply-account-presence', opts),

  // Media
  getMediaList: () => ipcRenderer.invoke('get-media-list'),
  uploadMedia: (files) => ipcRenderer.invoke('upload-media', files),
  deleteMedia: (filename) => ipcRenderer.invoke('delete-media', filename),
  copyImageKey: (filename) => ipcRenderer.invoke('copy-image-key', filename),

  // Automations (idle / game detect / media now-playing)
  getAutomations: () => ipcRenderer.invoke('get-automations'),
  saveAutomations: (auto) => ipcRenderer.invoke('save-automations', auto),
  getNowPlaying: () => ipcRenderer.invoke('get-now-playing'),
  getAutomationStatus: () => ipcRenderer.invoke('get-automation-status'),
  onAutomationStatus: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('automation-status', handler);
    return () => ipcRenderer.removeListener('automation-status', handler);
  },

  // Connection testing
  testConnection: (options) => ipcRenderer.invoke('test-connection', options),

  // Presets
  getPresets: () => ipcRenderer.invoke('get-presets'),
  getDefaultPresets: () => ipcRenderer.invoke('get-default-presets'),
  savePresets: (presets) => ipcRenderer.invoke('save-presets', presets),

  // Presence history + stats
  getPresenceHistory: () => ipcRenderer.invoke('get-presence-history'),
  clearPresenceHistory: () => ipcRenderer.invoke('clear-presence-history'),

  // Full backup / restore
  exportAll: () => ipcRenderer.invoke('export-all'),
  importAll: (data) => ipcRenderer.invoke('import-all', data),
  resetDefaults: () => ipcRenderer.invoke('reset-defaults'),

  // Pomodoro focus timer
  startPomodoro: (config) => ipcRenderer.invoke('start-pomodoro', config),
  stopPomodoro: () => ipcRenderer.invoke('stop-pomodoro'),
  getPomodoroStatus: () => ipcRenderer.invoke('get-pomodoro-status'),
  onPomodoroStatus: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('pomodoro-status', handler);
    return () => ipcRenderer.removeListener('pomodoro-status', handler);
  },

  // Profiles import/export
  exportProfiles: () => ipcRenderer.invoke('export-profiles'),
  importProfiles: (data) => ipcRenderer.invoke('import-profiles', data),

  getEnhancements: () => ipcRenderer.invoke('get-enhancements'),
  saveEnhancements: (data) => ipcRenderer.invoke('save-enhancements', data),
  inspectMedia: (filename) => ipcRenderer.invoke('inspect-media', filename),
  convertClip: (opts) => ipcRenderer.invoke('convert-clip', opts),
  listPlugins: () => ipcRenderer.invoke('list-plugins'),
  testWebhook: () => ipcRenderer.invoke('test-webhook'),
  lintPresence: (activity) => ipcRenderer.invoke('lint-presence', activity),
  moreTool: (action, opts) => ipcRenderer.invoke('more-tool', { action, opts }),
  profilePackExport: () => ipcRenderer.invoke('profile-pack-export'),
  profilePackImport: (text) => ipcRenderer.invoke('profile-pack-import', text),
  soundboardRoute: (opts) => ipcRenderer.invoke('soundboard-route', opts),
  statsExport: (format) => ipcRenderer.invoke('stats-export', format),
  profilePack: (opts) => ipcRenderer.invoke('profile-pack', opts),
  browseAssets: (appId) => ipcRenderer.invoke('browse-assets', appId),
  // Auto-update (check on by default; download/install click-only)
  getUpdateStatus: () => ipcRenderer.invoke('update-get'),
  checkForUpdates: () => ipcRenderer.invoke('update-check'),
  downloadUpdate: () => ipcRenderer.invoke('update-download'),
  installUpdate: () => ipcRenderer.invoke('update-install'),
  dismissUpdate: () => ipcRenderer.invoke('update-dismiss'),
  onUpdateStatus: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('update-status', handler);
    return () => ipcRenderer.removeListener('update-status', handler);
  },
  // Utilities
  openUrl: (url) => ipcRenderer.invoke('open-url', url),

  // Event listeners
  onRpcStatus: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('rpc-status', handler);
    return () => ipcRenderer.removeListener('rpc-status', handler);
  },
  onRpcError: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('rpc-error', handler);
    return () => ipcRenderer.removeListener('rpc-error', handler);
  },
  onPresenceUpdated: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('presence-updated', handler);
    return () => ipcRenderer.removeListener('presence-updated', handler);
  },
  onPresenceCleared: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('presence-cleared', handler);
    return () => ipcRenderer.removeListener('presence-cleared', handler);
  },
  onMediaUpdated: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('media-updated', handler);
    return () => ipcRenderer.removeListener('media-updated', handler);
  },
  onNavigateTo: (callback) => {
    const handler = (_event, view) => callback(view);
    ipcRenderer.on('navigate-to', handler);
    return () => ipcRenderer.removeListener('navigate-to', handler);
  },
  onDiscordInstances: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('discord-instances', handler);
    return () => ipcRenderer.removeListener('discord-instances', handler);
  },
});
