/**
 * Wicked RP — Electron main process (Production v2.1)
 * Discord Rich Presence, media server, tray, auto-startup, IPC, presets, themes,
 * window state persistence, keyboard shortcuts, about/error dialogs.
 */

const { app, BrowserWindow, ipcMain, Tray, nativeImage, shell, globalShortcut, Menu, powerMonitor, Notification } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');
const net = require('net');
const { execSync, exec } = require('child_process');
const util = require('util');
const execAsync = util.promisify(exec);
const { Client } = require('discord-rpc');
const Store = require('electron-store');
const log = require('electron-log');
const chokidar = require('chokidar');

const store = new Store();

// ---------------------------------------------------------------- constants
const DEFAULT_DISCORD_APP_ID = '1573677093601017927';
const APP_VERSION = '2.7.0';
const MEDIA_DIR = path.join(app.getPath('userData'), 'media');
const PRESETS_FILE = path.join(app.getPath('userData'), 'presets.json');
const THEMES_FILE = path.join(app.getPath('userData'), 'themes.json');
const WINDOW_STATE_FILE = path.join(app.getPath('userData'), 'window-state.json');
const MEDIA_PORT = 47321;

// Discord IPC pipe names (Windows)
const DISCORD_PIPES = [
  { name: 'Discord', pipePattern: '\\\\?\\pipe\\discord-ipc-', types: ['stable'] },
  { name: 'Discord PTB', pipePattern: '\\\\?\\pipe\\discord-ipc-', types: ['ptb'] },
  { name: 'Discord Canary', pipePattern: '\\\\?\\pipe\\discord-ipc-', types: ['canary'] },
];

// ---------------------------------------------------------------- ensure dirs
if (!fs.existsSync(MEDIA_DIR)) {
  fs.mkdirSync(MEDIA_DIR, { recursive: true });
}

// ---------------------------------------------------------------- window state
function getWindowState() {
  try {
    if (fs.existsSync(WINDOW_STATE_FILE)) {
      return JSON.parse(fs.readFileSync(WINDOW_STATE_FILE, 'utf8'));
    }
  } catch (e) { /* ignore */ }
  return { x: undefined, y: undefined, width: 1100, height: 760, maximized: false };
}

function saveWindowState(win) {
  if (!win || win.isDestroyed()) return;
  const [x, y] = win.getPosition();
  const [w, h] = win.getSize();
  const state = { x, y, width: w, height: h, maximized: win.isMaximized() };
  try {
    fs.writeFileSync(WINDOW_STATE_FILE, JSON.stringify(state, null, 2));
  } catch (e) { log.error('Failed to save window state:', e.message); }
}

// ---------------------------------------------------------------- app state
let mainWindow = null;
let tray = null;
let rpcClients = {}; // keyed by discordType
let rpcConnected = false;
let currentActivity = null;
let isQuitting = false;
let reconnectTimer = null;
let reconnectAttempts = 0;
const MAX_RECONNECT_ATTEMPTS = 10;
let mediaServer = null;
let mediaWatcher = null;
let globalShortcutsRegistered = false;
let activeDiscordTypes = []; // currently connected Discord types
let loginFailures = {};      // type -> timestamp until which we skip re-login attempts (backoff)
let connectingTypes = {};    // types with a connection attempt currently in flight

// ---------------------------------------------------------------- Discord detection
const DISCORD_INSTANCES = [
  { id: 'discord', name: 'Discord', processName: 'Discord.exe', pipeBase: '\\\\?\\pipe\\discord-ipc-' },
  { id: 'discordptb', name: 'Discord PTB', processName: 'DiscordPTB.exe', pipeBase: '\\\\?\\pipe\\discord-ipc-' },
  { id: 'discordcanary', name: 'Discord Canary', processName: 'DiscordCanary.exe', pipeBase: '\\\\?\\pipe\\discord-ipc-' },
];

let processListCache = { at: 0, procs: [] };

// One non-blocking tasklist call, cached 4s — shared by Discord detection + game automations
async function listRunningProcesses() {
  if (Date.now() - processListCache.at < 4000) return processListCache.procs;
  try {
    const { stdout } = await execAsync('tasklist /FO CSV /NH', { encoding: 'utf8', windowsHide: true, maxBuffer: 1024 * 1024 * 4 });
    const procs = [];
    for (const line of stdout.split('\n')) {
      const m = line.match(/^"([^"]+)"/);
      if (m) procs.push(m[1].toLowerCase());
    }
    processListCache = { at: Date.now(), procs };
    return procs;
  } catch (e) {
    return processListCache.procs || [];
  }
}

async function detectRunningDiscord() {
  const procs = await listRunningProcesses();
  return DISCORD_INSTANCES
    .filter((inst) => procs.includes(inst.processName.toLowerCase()))
    .map((inst) => ({
      id: inst.id,
      name: inst.name,
      processName: inst.processName,
      pipeBase: inst.pipeBase,
      running: true,
    }));
}

async function getDiscordInstances() {
  return detectRunningDiscord();
}

function tryPipeConnect(pipeBase, pipeNum, timeout = 500) {
  return new Promise((resolve, reject) => {
    const socket = new net.Socket();
    const timer = setTimeout(() => {
      socket.destroy();
      reject(new Error('timeout'));
    }, timeout);
    socket.connect(pipeBase + pipeNum, 'localhost', () => {
      clearTimeout(timer);
      socket.end();
      resolve(pipeNum);
    });
    socket.on('error', () => {
      clearTimeout(timer);
      reject(new Error('connection refused'));
    });
    socket.on('timeout', () => {
      clearTimeout(timer);
      socket.destroy();
      reject(new Error('timeout'));
    });
  });
}

async function findAvailablePipe(inst) {
  for (let i = 0; i < 10; i++) {
    try {
      await tryPipeConnect(inst.pipeBase, i);
      return i;
    } catch (e) { /* try next */ }
  }
  return null;
}

// ---------------------------------------------------------------- media server
function startMediaServer() {
  if (mediaServer) return;

  mediaServer = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${MEDIA_PORT}`);
    const pathname = url.pathname;
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };

    if (req.method === 'OPTIONS') {
      res.writeHead(204, cors);
      res.end();
      return;
    }

    const sendJson = (code, obj) => {
      res.writeHead(code, { 'Content-Type': 'application/json', ...cors });
      res.end(JSON.stringify(obj));
    };

    const readBody = () => new Promise((resolve) => {
      let body = '';
      req.on('data', (c) => { body += c; });
      req.on('end', () => {
        try { resolve(JSON.parse(body || '{}')); } catch (e) { resolve({}); }
      });
    });

    // ---------------- Local HTTP API (open, keyless) ----------------
    try {
      if (pathname === '/api/status') {
        const user = Object.values(rpcClients).find((c) => c.user)?.user || null;
        return sendJson(200, {
          app: 'Wicked RP', version: APP_VERSION, connected: rpcConnected,
          user, activity: currentActivity, mode: automationState.mode,
        });
      }
      if (pathname === '/api/presence' && req.method === 'POST') {
        const body = await readBody();
        const hasDetails = body && body.details && String(body.details).trim();
        const hasState = body && body.state && String(body.state).trim();
        if (!hasDetails && !hasState) return sendJson(400, { success: false, error: 'details or state required' });
        setActivity({
          details: hasDetails ? String(body.details).slice(0, 128) : '',
          state: hasState ? String(body.state).slice(0, 128) : '',
          type: body.type !== undefined ? Number(body.type) : 0,
          largeImageKey: body.largeImageKey || null,
          smallImageKey: body.smallImageKey || null,
          buttons: Array.isArray(body.buttons) ? body.buttons.slice(0, 2) : [],
        });
        return sendJson(200, { success: true });
      }
      if (pathname === '/api/clear' && req.method === 'POST') {
        clearActivity();
        return sendJson(200, { success: true });
      }
      if (pathname === '/api/profiles' && req.method === 'GET') {
        const profiles = store.get('profiles', []);
        return sendJson(200, { profiles: profiles.map((p) => ({ name: p.name, details: p.activity && p.activity.details })) });
      }
      if (pathname === '/api/profiles/apply' && req.method === 'POST') {
        const body = await readBody();
        const profiles = store.get('profiles', []);
        const p = profiles.find((x) => x.name === body.name);
        if (!p) return sendJson(404, { success: false, error: 'profile not found' });
        setActivity(p.activity);
        return sendJson(200, { success: true, applied: p.name });
      }
    } catch (apiErr) {
      return sendJson(500, { success: false, error: apiErr.message });
    }

    // ---------------- Web dashboard (control from your phone) ----------------
    if (pathname === '/' || pathname === '/dashboard') {
      const dashboard = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Wicked RP — Remote</title><style>
body{background:#0a0a0a;color:#f5f5f5;font-family:system-ui,sans-serif;margin:0;padding:24px;max-width:520px;margin:0 auto}
h1{font-size:20px;color:#ff3b30} .card{background:#161616;border:1px solid #2a2a2a;border-radius:14px;padding:16px;margin-bottom:14px}
input{width:100%;box-sizing:border-box;background:#0f0f0f;border:1px solid #333;color:#fff;border-radius:8px;padding:10px;margin:4px 0}
button{background:#ff3b30;color:#fff;border:none;border-radius:8px;padding:11px 16px;font-weight:700;width:100%;margin-top:6px}
.ghost{background:#222} .row{display:flex;gap:8px} .st{font-size:13px;color:#aaa} .on{color:#34c759;font-weight:700}
p{margin:6px 0} a{color:#ff3b30}
</style></head><body>
<h1>🔥 Wicked RP Remote</h1>
<div class="card"><div class="st" id="st">Loading…</div></div>
<div class="card">
  <p><b>Quick presence</b></p>
  <input id="details" placeholder="Activity name (e.g. Gaming)">
  <input id="state" placeholder="Details (e.g. Playing an epic game)">
  <button onclick="apply()">Apply Presence</button>
  <button class="ghost" onclick="clearP()">Clear Presence</button>
</div>
<div class="card">
  <p><b>Profiles</b></p><div id="profiles" class="st">Loading…</div>
</div>
<p class="st">Local API docs: <a href="/api/status">/api/status</a> · POST /api/presence · POST /api/clear</p>
<script>
async function refresh(){
  try{ const r = await fetch('/api/status'); const j = await r.json();
  document.getElementById('st').innerHTML = j.connected
    ? '<span class="on">● Connected</span> as @'+(j.user&&j.user.displayName||'?')+'<br>Mode: '+j.mode+'<br>'+(j.activity?('Now: '+j.activity.details):'No activity set')
    : '<span style="color:#ff453a">● Disconnected</span> — open Discord and Wicked RP will auto-connect';
  }catch(e){document.getElementById('st').textContent='Wicked RP not reachable'}
}
async function apply(){
  const d=document.getElementById('details').value; if(!d) return;
  await fetch('/api/presence',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({details:d,state:document.getElementById('state').value})});
  refresh();
}
async function clearP(){ await fetch('/api/clear',{method:'POST'}); refresh(); }
async function loadProfiles(){
  const r = await fetch('/api/profiles'); const j = await r.json();
  const el = document.getElementById('profiles'); el.innerHTML='';
  (j.profiles||[]).forEach(p=>{ const b=document.createElement('button'); b.className='ghost'; b.textContent='▶ '+p.name;
    b.onclick=async()=>{ await fetch('/api/profiles/apply',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:p.name})}); refresh(); };
    el.appendChild(b); });
  if(!(j.profiles||[]).length) el.textContent='No profiles saved yet.';
}
refresh(); loadProfiles(); setInterval(refresh,5000);
</script></body></html>`;
      res.writeHead(200, { 'Content-Type': 'text/html', ...cors });
      res.end(dashboard);
      return;
    }

    // ---------------- Media file serving ----------------
    const filePath = path.join(MEDIA_DIR, decodeURIComponent(url.pathname.replace(/^\//, '')));
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' });
      res.end('Not found');
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const mimeTypes = {
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.mp4': 'video/mp4',
      '.webm': 'video/webm',
      '.mov': 'video/quicktime',
    };
    res.writeHead(200, { 'Content-Type': mimeTypes[ext] || 'application/octet-stream', ...cors });
    fs.createReadStream(filePath).pipe(res);
  });

  mediaServer.listen(MEDIA_PORT, '127.0.0.1', () => {
    log.info(`Media server running on http://127.0.0.1:${MEDIA_PORT}`);
  });

  // Handle port conflicts gracefully (e.g. a second app instance is already serving media)
  mediaServer.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      log.warn(`Port ${MEDIA_PORT} already in use — another instance is serving media. Continuing without local media server.`);
      mediaServer = null;
      if (mediaWatcher) {
        mediaWatcher.close();
        mediaWatcher = null;
      }
    } else {
      log.error('Media server error:', err.message);
    }
  });

  mediaWatcher = chokidar.watch(MEDIA_DIR, { ignored: /(^|[\/\\])\../ });
  mediaWatcher.on('add', (file) => broadcast('media-updated', { action: 'add', file }));
  mediaWatcher.on('unlink', (file) => broadcast('media-updated', { action: 'remove', file }));
}

function stopMediaServer() {
  if (mediaServer) {
    mediaServer.close();
    mediaServer = null;
  }
  if (mediaWatcher) {
    mediaWatcher.close();
    mediaWatcher = null;
  }
}

function getMediaList() {
  try {
    const files = fs.readdirSync(MEDIA_DIR);
    return files.map((f) => {
      const stat = fs.statSync(path.join(MEDIA_DIR, f));
      const ext = path.extname(f).toLowerCase();
      return {
        name: f,
        path: f,
        url: `http://127.0.0.1:${MEDIA_PORT}/${encodeURIComponent(f)}`,
        size: stat.size,
        mtime: stat.mtimeMs,
        isImage: ['.png', '.jpg', '.jpeg', '.gif', '.webp'].includes(ext),
        isVideo: ['.mp4', '.webm', '.mov'].includes(ext),
      };
    });
  } catch (e) {
    return [];
  }
}

// ---------------------------------------------------------------- window
function createMainWindow() {
  const state = getWindowState();

  mainWindow = new BrowserWindow({
    x: state.x,
    y: state.y,
    width: state.width,
    height: state.height,
    minWidth: 850,
    minHeight: 550,
    show: false,
    autoHideMenuBar: true,
    title: 'Wicked RP',
    icon: assetPath('icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  // Capture renderer errors so we can debug UI failures from the log
  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    if (level >= 2) { // warning and error
      log.error(`[renderer] ${message} (${sourceId}:${line})`);
    }
  });
  mainWindow.webContents.on('preload-error', (event, preloadPath, error) => {
    log.error(`[preload-error] ${preloadPath}: ${error.message}`);
  });
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    log.error(`[did-fail-load] ${errorCode} ${errorDescription} ${validatedURL}`);
  });

  mainWindow.once('ready-to-show', () => {
    if (state.maximized) mainWindow.maximize();
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.on('resize', () => saveWindowState(mainWindow));
  mainWindow.on('move', () => saveWindowState(mainWindow));

  return mainWindow;
}

function assetPath(name) {
  const p = path.join(__dirname, 'assets', name);
  return fs.existsSync(p) ? p : undefined;
}

// ---------------------------------------------------------------- Discord RPC (multi-instance)
function connectDiscord(discordType, appId) {
  if (rpcClients[discordType] && rpcClients[discordType].connected) {
    log.info(`Discord RPC already connected for ${discordType}`);
    return rpcClients[discordType];
  }

  // Guard: don't stack duplicate connection attempts on the same Discord
  if (connectingTypes[discordType]) {
    return null;
  }
  connectingTypes[discordType] = true;

  const inst = DISCORD_INSTANCES.find((i) => i.id === discordType);
  if (!inst) {
    log.error(`Unknown Discord type: ${discordType}`);
    return null;
  }

  const client = new Client({ transport: 'ipc' });
  rpcClients[discordType] = { client, connected: false, appId, user: null };

  client.on('ready', () => {
    rpcClients[discordType].connected = true;
    rpcConnected = true;
    delete connectingTypes[discordType];
    delete loginFailures[discordType];
    if (!activeDiscordTypes.includes(discordType)) activeDiscordTypes.push(discordType);
    // Capture the connected Discord account
    const user = client.user ? {
      id: client.user.id,
      username: client.user.username,
      discriminator: client.user.discriminator || '0',
      displayName: client.user.globalName || client.user.username,
    } : null;
    if (rpcClients[discordType]) rpcClients[discordType].user = user;
    log.info(`Discord RPC ready for ${discordType}${user ? ` as ${user.displayName}` : ''}`);
    broadcast('rpc-status', { connected: true, discordType, appId, user, instances: getConnectedInstances() });
    if (currentActivity) {
      setActivity(currentActivity, discordType);
    }
  });

  client.on('disconnected', () => {
    rpcClients[discordType].connected = false;
    activeDiscordTypes = activeDiscordTypes.filter((t) => t !== discordType);
    log.warn(`Discord RPC disconnected for ${discordType}`);
    if (activeDiscordTypes.length === 0) {
      rpcConnected = false;
      broadcast('rpc-status', { connected: false, instances: [] });
    } else {
      broadcast('rpc-status', { connected: true, discordType, connected: false, instances: getConnectedInstances() });
    }
    scheduleReconnect();
  });

  client.on('error', (err) => {
    log.error(`Discord RPC error for ${discordType}:`, err.message);
    broadcast('rpc-error', { message: err.message, discordType });
  });

  // Find available pipe and connect
  findAvailablePipe(inst).then((pipeNum) => {
    if (pipeNum === null) {
      log.error(`No available IPC pipe for ${discordType}`);
      broadcast('rpc-error', { message: `No IPC pipe available for ${inst.name}`, discordType });
      loginFailures[discordType] = Date.now() + 60000;
      delete connectingTypes[discordType];
      return;
    }
    // discord-rpc uses pipe number via options
    client.login({ clientId: appId }).catch((err) => {
      log.error(`Failed to login to Discord RPC for ${discordType}:`, err.message);
      broadcast('rpc-error', { message: err.message, discordType });
      // Back off: don't hammer a Discord that refuses RPC (e.g. Canary with no pipe)
      loginFailures[discordType] = Date.now() + 60000;
      delete connectingTypes[discordType];
      rpcClients[discordType].connected = false;
      broadcast('rpc-status', { connected: false, instances: getConnectedInstances() });
    });
  }).catch((err) => {
    delete connectingTypes[discordType];
    log.error(`Pipe detection failed for ${discordType}:`, err.message);
  });

  return rpcClients[discordType];
}

function getConnectedInstances() {
  return activeDiscordTypes.map((t) => {
    const inst = DISCORD_INSTANCES.find((i) => i.id === t);
    return { id: t, name: inst ? inst.name : t, connected: rpcClients[t]?.connected || false };
  });
}

function setActivity(activity, discordType = null) {
  currentActivity = activity;
  recordPresenceStart(activity);

  const typesToUpdate = discordType ? [discordType] : activeDiscordTypes;

  for (const type of typesToUpdate) {
    const clientData = rpcClients[type];
    if (!clientData || !clientData.connected || !clientData.client) continue;

    const rpcActivity = {
      type: activity.type !== undefined ? activity.type : 0, // 0=Playing, 1=Streaming, 2=Listening, 3=Watching, 5=Competing
      instance: false,
    };

    // discord-rpc rejects empty strings — omit fields instead of sending ''
    if (activity.details && String(activity.details).trim()) rpcActivity.details = String(activity.details).slice(0, 128);
    if (activity.state && String(activity.state).trim()) rpcActivity.state = String(activity.state).slice(0, 128);
    if (activity.startTimestamp) rpcActivity.startTimestamp = activity.startTimestamp;
    if (activity.endTimestamp) rpcActivity.endTimestamp = activity.endTimestamp;
    if (activity.largeImageKey) {
      rpcActivity.largeImageKey = activity.largeImageKey;
      if (activity.largeImageText) rpcActivity.largeImageText = String(activity.largeImageText).slice(0, 128);
    }
    if (activity.smallImageKey) {
      rpcActivity.smallImageKey = activity.smallImageKey;
      if (activity.smallImageText) rpcActivity.smallImageText = String(activity.smallImageText).slice(0, 128);
    }

    // Streaming activity type requires a Twitch URL
    if (activity.type === 1 && activity.streamUrl) {
      rpcActivity.url = activity.streamUrl;
    }

    if (activity.buttons && activity.buttons.length > 0) {
      const validButtons = activity.buttons
        .filter((b) => b.label && String(b.label).trim() && b.url && String(b.url).trim())
        .slice(0, 2)
        .map((b) => ({ label: String(b.label).slice(0, 32), url: String(b.url) }));
      if (validButtons.length > 0) rpcActivity.buttons = validButtons;
    }

    if (activity.partySize && activity.partyMax) {
      rpcActivity.party = { size: [activity.partySize, activity.partyMax] };
    }

    if (activity.matchSecret) rpcActivity.matchSecret = activity.matchSecret;
    if (activity.joinSecret) rpcActivity.joinSecret = activity.joinSecret;
    if (activity.spectateSecret) rpcActivity.spectateSecret = activity.spectateSecret;

    clientData.client.setActivity(rpcActivity).catch((err) => {
      log.error(`Failed to set activity for ${type}:`, err.message);
      broadcast('rpc-error', { message: err.message, discordType: type });
    });
  }
}

function clearActivity() {
  closeCurrentPresenceEntry(Date.now());
  currentActivity = null;
  for (const type of activeDiscordTypes) {
    const clientData = rpcClients[type];
    if (clientData && clientData.connected && clientData.client) {
      clientData.client.clearActivity().catch((err) => {
        log.error(`Failed to clear activity for ${type}:`, err.message);
      });
    }
  }
}

function disconnectDiscord(discordType = null) {
  clearActivity();
  const types = discordType ? [discordType] : [...activeDiscordTypes];
  for (const type of types) {
    const clientData = rpcClients[type];
    if (clientData && clientData.client) {
      try { clientData.client.destroy(); } catch (e) { /* ignore */ }
      clientData.connected = false;
      delete rpcClients[type];
    }
  }
  activeDiscordTypes = activeDiscordTypes.filter((t) => !types.includes(t));
  rpcConnected = activeDiscordTypes.length > 0;
  broadcast('rpc-status', { connected: rpcConnected, instances: getConnectedInstances() });
}

function scheduleReconnect() {
  if (isQuitting || reconnectTimer) return;
  if (reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
    log.warn('Max reconnect attempts reached');
    return;
  }
  reconnectAttempts++;
  const delay = Math.min(1000 * Math.pow(2, reconnectAttempts), 30000);
  log.info(`Scheduling Discord RPC reconnect attempt ${reconnectAttempts} in ${delay}ms`);
  reconnectTimer = setTimeout(async () => {
    reconnectTimer = null;
    log.info('Attempting Discord RPC reconnect...');
    const savedAppId = store.get('discordAppId', DEFAULT_DISCORD_APP_ID);
    const instances = await getDiscordInstances();
    for (const inst of instances) {
      connectDiscord(inst.id, savedAppId);
    }
  }, delay);
}

function resetReconnect() {
  reconnectAttempts = 0;
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
}

// ---------------------------------------------------------------- Automations
// Idle presence, game auto-detection, and keyless media (Spotify/YouTube/etc)
// now-playing presence — inspired by Vencord's CustomRPC + Discord game activity.

let automations = store.get('automations', {
  gameDetect: false,
  gameRules: [],              // [{ id, process, details, state, largeImageKey }]
  idleDetect: false,
  idleThresholdMin: 10,       // minutes
  idleActivity: { details: 'Away', state: 'Idle — AFK' },
  mediaDetect: false,
  mediaTemplate: '🎵 {title}',
  mediaUseStateArtist: true,
  schedulerEnabled: false,    // rotate through profiles on an interval
  schedulerIntervalMin: 30,
  weatherEnabled: false,      // keyless via Open-Meteo
  weatherLat: '',
  weatherLon: '',
  weatherTemplate: '🌍 {temp}°C — {desc}',
  statsEnabled: false,        // CPU / RAM in presence, keyless
  statsTemplate: '💻 CPU {cpu}% | RAM {ram}%',
  batteryEnabled: false,      // laptop battery in ambient presence
  batteryTemplate: '🔋 {battery}%',
  scheduleEnabled: false,     // time-of-day presence rules
  scheduleRules: [],          // [{ id, start: 'HH:MM', end: 'HH:MM', details, state, largeImageKey }]
  rotationEnabled: false,     // rotate custom messages
  rotationIntervalMin: 15,
  rotationMessages: '',       // one message per line
  breakReminderEnabled: false, // notify after N hours of continuous gaming
  breakReminderHours: 2,
  activeAppEnabled: false,    // show the app/window you're using (PreMiD-lite, keyless)
  activeAppTemplate: '📁 {app}',
  activeAppShowTitle: false,  // put the window title on the second line
  pomodoro: { workMin: 25, breakMin: 5, cycles: 4 }, // focus timer config
});

let schedulerState = { index: 0, lastRotate: 0 };
let ambientState = { weather: null, stats: null, battery: null, lastWeatherFetch: 0, lastStatsFetch: 0, applied: false };
let timeSlotState = { slot: null, lastRotate: 0, rotationIndex: 0 };

let automationState = {
  mode: 'manual',             // manual | game | idle | media | activeapp | schedule | rotation | ambient
  savedManual: null,          // activity to restore when automation ends
  gameMatchId: null,
  gameStartedAt: null,        // for the gaming break reminder
  breakNotified: false,
  mediaTrackKey: null,
  activeAppKey: null,
  isIdle: false,
};

let smtcUnavailable = false;  // stop retrying SMTC if WinRT isn't available

function saveAutomationsStore() {
  store.set('automations', automations);
}

function buildRuleActivity(rule) {
  return {
    details: rule.details || rule.process,
    state: rule.state || '',
    type: 0,
    largeImageKey: rule.largeImageKey || null,
    largeImageText: rule.details || '',
  };
}

function buildMediaActivity(track) {
  const tpl = automations.mediaTemplate || '🎵 {title}';
  const details = tpl
    .replace(/\{title\}/g, track.title || '')
    .replace(/\{artist\}/g, track.artist || '')
    .replace(/\{album\}/g, track.album || '')
    .slice(0, 128);
  const act = {
    details,
    state: automations.mediaUseStateArtist && !tpl.includes('{artist}') ? (track.artist || '').slice(0, 128) : '',
    type: 2, // LISTENING TO
  };
  return act;
}

// Keyless Windows now-playing via SMTC (System Media Transport Controls).
// Reads whatever is playing: Spotify, browsers, YouTube in Chrome, etc. No API keys.
async function getNowPlaying() {
  if (process.platform !== 'win32' || smtcUnavailable) return null;
  const ps = `
    Add-Type -AssemblyName System.Runtime.WindowsRuntime | Out-Null
    $asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1' })[0]
    function Await($WinRtTask, $ResultType) {
      $asTask = $asTaskGeneric.MakeGenericMethod($ResultType)
      $netTask = $asTask.Invoke($null, @($WinRtTask))
      $netTask.Wait(-1) | Out-Null
      $netTask.Result
    }
    try {
      $mgr = Await ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
      $s = $mgr.GetCurrentSession()
      if ($s) {
        $props = Await ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
        Write-Output ("OK|" + $props.Title + "|" + $props.Artist + "|" + $props.Album)
      } else { Write-Output "NONE|" }
    } catch { Write-Output ("ERR|" + $_.Exception.Message) }
  `;
  const encoded = Buffer.from(ps, 'utf16le').toString('base64');
  try {
    const { stdout } = await execAsync(`powershell -NoProfile -EncodedCommand ${encoded}`, { encoding: 'utf8', windowsHide: true, timeout: 8000 });
    const line = (stdout || '').split('\n').find((l) => l.startsWith('OK|') || l.startsWith('NONE|') || l.startsWith('ERR|'));
    if (!line) return null;
    if (line.startsWith('ERR|')) {
      log.warn('SMTC error:', line.slice(4).trim());
      return null;
    }
    if (line.startsWith('NONE|')) return null;
    const [, title = '', artist = '', album = ''] = line.split('|');
    if (!title.trim()) return null;
    return { title: title.trim(), artist: artist.trim(), album: album.trim() };
  } catch (e) {
    // WinRT not available (rare) — disable to avoid log spam
    smtcUnavailable = true;
    log.warn('Now-playing detection unavailable:', e.message);
    return null;
  }
}

// ---- Active App detection (keyless): what app/window is the user using? ----
let fgAppCache = { at: 0, app: null };
async function getForegroundApp() {
  if (process.platform !== 'win32') return null;
  if (Date.now() - fgAppCache.at < 12000) return fgAppCache.app;
  const ps = `
$src = @'
using System;
using System.Runtime.InteropServices;
public class FGWin {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint procId);
}
'@
Add-Type -TypeDefinition $src
$h = [FGWin]::GetForegroundWindow()
$procId = 0
[FGWin]::GetWindowThreadProcessId($h, [ref]$procId) | Out-Null
$p = Get-Process -Id $procId -ErrorAction SilentlyContinue
if ($p -and $p.MainWindowTitle) { Write-Output ("OK|" + $p.ProcessName + "|" + $p.MainWindowTitle) } else { Write-Output "NONE|" }
`;
  const encoded = Buffer.from(ps, 'utf16le').toString('base64');
  try {
    const { stdout } = await execAsync(`powershell -NoProfile -EncodedCommand ${encoded}`, { encoding: 'utf8', windowsHide: true, timeout: 10000 });
    const line = (stdout || '').split('\n').find((l) => l.startsWith('OK|') || l.startsWith('NONE|'));
    if (!line || line.startsWith('NONE|')) { fgAppCache = { at: Date.now(), app: null }; return null; }
    const [, procName = '', title = ''] = line.split('|');
    const friendly = FRIENDLY_APP_NAMES[procName.toLowerCase()] || procName.replace(/\.exe$/i, '');
    const app = { process: procName.toLowerCase(), name: friendly, title: (title || '').trim() };
    fgAppCache = { at: Date.now(), app };
    return app;
  } catch (e) {
    return fgAppCache.app;
  }
}

const FRIENDLY_APP_NAMES = {
  'chrome.exe': 'Google Chrome', 'msedge.exe': 'Microsoft Edge', 'firefox.exe': 'Firefox',
  'code.exe': 'Visual Studio Code', 'devenv.exe': 'Visual Studio', 'sublime_text.exe': 'Sublime Text',
  'notepad++.exe': 'Notepad++', 'notepad.exe': 'Notepad', 'winword.exe': 'Microsoft Word',
  'excel.exe': 'Microsoft Excel', 'powerpnt.exe': 'PowerPoint', 'outlook.exe': 'Outlook',
  'spotify.exe': 'Spotify', 'discord.exe': 'Discord', 'steam.exe': 'Steam',
  'photoshop.exe': 'Photoshop', 'illustrator.exe': 'Illustrator', 'premierepro.exe': 'Premiere Pro',
  'davinciresolver.exe': 'DaVinci Resolve', 'obs64.exe': 'OBS Studio',
  'robloxplayerbeta.exe': 'Roblox', 'javaw.exe': 'Minecraft', 'terraform.exe': 'Terraform',
  'writer.exe': 'Writer', 'explorer.exe': 'File Explorer', 'powershell.exe': 'PowerShell',
  'windowsterminal.exe': 'Windows Terminal', 'cmd.exe': 'Command Prompt',
};

function buildActiveAppActivity(app) {
  const tpl = automations.activeAppTemplate || '📁 {app}';
  const details = tpl
    .replace(/\{app\}/g, app.name)
    .replace(/\{title\}/g, app.title)
    .slice(0, 128);
  const act = { details, state: '', type: 0 };
  if (automations.activeAppShowTitle && app.title && !tpl.includes('{title}')) {
    act.state = app.title.slice(0, 128);
  }
  return act;
}

// ---- Pomodoro focus timer (presence with live countdown) --------------------
let pomodoroState = { running: false, phase: null, phaseEnd: 0, cycle: 0, savedManual: null, timer: null };

function startPomodoro(config) {
  const cfg = {
    workMin: (config && config.workMin) || (automations.pomodoro && automations.pomodoro.workMin) || 25,
    breakMin: (config && config.breakMin) || (automations.pomodoro && automations.pomodoro.breakMin) || 5,
    cycles: (config && config.cycles) || (automations.pomodoro && automations.pomodoro.cycles) || 4,
  };
  if (pomodoroState.running) stopPomodoro();
  if (automationState.mode === 'manual') pomodoroState.savedManual = currentActivity;
  pomodoroState.running = true;
  pomodoroState.cycle = 1;
  pomodoroState.cfg = cfg;
  beginPhase('work');
  broadcast('pomodoro-status', getPomodoroStatus());
  log.info(`Pomodoro started: ${cfg.workMin}m work / ${cfg.breakMin}m break x ${cfg.cycles}`);
}

function beginPhase(phase) {
  const cfg = pomodoroState.cfg;
  const mins = phase === 'work' ? cfg.workMin : cfg.breakMin;
  pomodoroState.phase = phase;
  pomodoroState.phaseEnd = Date.now() + mins * 60 * 1000;
  setActivity({
    details: phase === 'work' ? '🍅 Focus session' : '☕ Pomodoro break',
    state: `${mins} minute${mins === 1 ? '' : 's'} — stay on task`,
    type: 0,
    endTimestamp: pomodoroState.phaseEnd,
  });
  broadcast('pomodoro-status', getPomodoroStatus());
}

function stopPomodoro() {
  if (pomodoroState.timer) { clearInterval(pomodoroState.timer); pomodoroState.timer = null; }
  const wasRunning = pomodoroState.running;
  pomodoroState.running = false;
  pomodoroState.phase = null;
  if (wasRunning) {
    automationState.mode = 'manual';
    if (pomodoroState.savedManual) {
      setActivity(pomodoroState.savedManual);
      broadcast('automation-status', { mode: 'manual' });
    }
  }
  pomodoroState.savedManual = null;
  broadcast('pomodoro-status', getPomodoroStatus());
  log.info('Pomodoro stopped');
}

function getPomodoroStatus() {
  return {
    running: pomodoroState.running,
    phase: pomodoroState.phase,
    cycle: pomodoroState.cycle,
    cycles: pomodoroState.cfg ? pomodoroState.cfg.cycles : 0,
    endsAt: pomodoroState.phaseEnd || null,
  };
}

function pomodoroTick() {
  if (!pomodoroState.running || isQuitting) return;
  if (Date.now() < pomodoroState.phaseEnd) return;
  const cfg = pomodoroState.cfg;
  if (pomodoroState.phase === 'work') {
    try {
      if (Notification.isSupported()) {
        const n = new Notification({ title: '🍅 Focus session complete!', body: 'Time for a break — you earned it.', icon: assetPath('icon.png') });
        n.show();
      }
    } catch (e) { /* ignore */ }
    beginPhase('break');
  } else {
    pomodoroState.cycle++;
    if (pomodoroState.cycle > cfg.cycles) {
      try {
        if (Notification.isSupported()) {
          const n = new Notification({ title: '🎉 Pomodoro complete!', body: `All ${cfg.cycles} focus cycles done. Great work!`, icon: assetPath('icon.png') });
          n.show();
        }
      } catch (e) { /* ignore */ }
      stopPomodoro();
      return;
    }
    try {
      if (Notification.isSupported()) {
        const n = new Notification({ title: '☕ Break over', body: `Focus cycle ${pomodoroState.cycle} of ${cfg.cycles} — back to work!`, icon: assetPath('icon.png') });
        n.show();
      }
    } catch (e) { /* ignore */ }
    beginPhase('work');
  }
}

// Keyless weather via Open-Meteo (no API key required)
async function fetchWeather() {
  const { weatherLat, weatherLon } = automations;
  if (!weatherLat || !weatherLon) return null;
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(weatherLat)}&longitude=${encodeURIComponent(weatherLon)}&current_weather=true`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    const j = await res.json();
    if (j && j.current_weather) {
      const code = j.current_weather.weathercode;
      const descs = { 0: 'Clear ☀️', 1: 'Mostly clear 🌤️', 2: 'Partly cloudy ⛅', 3: 'Overcast ☁️', 45: 'Fog 🌫️', 51: 'Drizzle 🌦️', 61: 'Rain 🌧️', 63: 'Rain 🌧️', 65: 'Heavy rain ⛈️', 71: 'Snow ❄️', 73: 'Snow ❄️', 75: 'Heavy snow ❄️', 80: 'Showers 🌦️', 95: 'Thunderstorm ⛈️' };
      return {
        temp: Math.round(j.current_weather.temperature),
        desc: descs[code] || 'Cloudy ☁️',
        wind: Math.round(j.current_weather.windspeed),
      };
    }
  } catch (e) {
    log.warn('Weather fetch failed (non-fatal):', e.message);
  }
  return null;
}

// Keyless CPU/RAM stats
async function fetchStats() {
  const os = require('os');
  const totalMem = os.totalmem();
  const freeMem = os.freemem();
  const ram = Math.round(((totalMem - freeMem) / totalMem) * 100);
  let cpu = null;
  try {
    const { stdout } = await execAsync('powershell -NoProfile -Command "(Get-CimInstance Win32_Processor).LoadPercentage"', { encoding: 'utf8', windowsHide: true, timeout: 6000 });
    cpu = parseInt(stdout.trim(), 10);
  } catch (e) { /* ignore */ }
  // Battery (laptops only — returns null on desktops)
  let battery = null, charging = false;
  try {
    const { stdout } = await execAsync('powershell -NoProfile -Command "$b = Get-CimInstance Win32_Battery; if ($b) { Write-Output (\"OK|\" + [int]$b.EstimatedChargeRemaining + \"|\" + ($b.BatteryStatus -eq 2)) } else { Write-Output \"NONE|\" }"', { encoding: 'utf8', windowsHide: true, timeout: 6000 });
    const line = (stdout || '').trim();
    if (line.startsWith('OK|')) {
      const parts = line.split('|');
      battery = parseInt(parts[1], 10);
      charging = parts[2] === 'True';
    }
  } catch (e) { /* ignore */ }
  return { ram, cpu: isNaN(cpu) ? null : cpu, uptimeMin: Math.floor(process.uptime() / 60), battery, charging };
}

function buildAmbientActivity() {
  const parts = [];
  if (automations.weatherEnabled && ambientState.weather) {
    parts.push(automations.weatherTemplate
      .replace(/\{temp\}/g, ambientState.weather.temp)
      .replace(/\{desc\}/g, ambientState.weather.desc)
      .replace(/\{wind\}/g, ambientState.weather.wind));
  }
  if (automations.statsEnabled && ambientState.stats) {
    parts.push(automations.statsTemplate
      .replace(/\{cpu\}/g, ambientState.stats.cpu ?? '—')
      .replace(/\{ram\}/g, ambientState.stats.ram)
      .replace(/\{uptime\}/g, ambientState.stats.uptimeMin));
  }
  if (automations.batteryEnabled && ambientState.stats && ambientState.stats.battery !== null && ambientState.stats.battery !== undefined) {
    parts.push(automations.batteryTemplate
      .replace(/\{battery\}/g, ambientState.stats.battery)
      .replace(/\{charging\}/g, ambientState.stats.charging ? '⚡' : '🔌'));
  }
  const text = parts.join('  ').slice(0, 128);
  return text ? { details: text, state: '', type: 0 } : null;
}

// Time-of-day schedule rules: active if now between start and end (handles overnight wrap)
function activeScheduleRule() {
  if (!automations.scheduleEnabled || !Array.isArray(automations.scheduleRules)) return null;
  const now = new Date();
  const mins = now.getHours() * 60 + now.getMinutes();
  const today = now.getDay(); // 0 = Sunday
  const toMin = (s) => {
    const [h, m] = String(s).split(':').map((x) => parseInt(x, 10) || 0);
    return h * 60 + m;
  };
  for (const r of automations.scheduleRules) {
    try {
      // Day-of-week filter: rule.days is an array of 0-6 (empty/missing = every day)
      if (Array.isArray(r.days) && r.days.length > 0 && !r.days.includes(today)) continue;
      const start = toMin(r.start);
      const end = toMin(r.end);
      const hit = start <= end ? (mins >= start && mins < end) : (mins >= start || mins < end);
      if (hit) return r;
    } catch (e) { /* skip bad rule */ }
  }
  return null;
}

// Scheduler: rotate through chosen profiles every N minutes
function schedulerTick() {
  const a = automations;
  if (!a.schedulerEnabled || !rpcConnected || automationState.mode !== 'manual') return;
  const profiles = store.get('profiles', []);
  const chosen = profiles.filter((p) => (a.schedulerProfileIds || []).includes(p.id));
  if (chosen.length === 0) return;
  const intervalMs = (a.schedulerIntervalMin || 30) * 60 * 1000;
  if (Date.now() - schedulerState.lastRotate < intervalMs) return;
  const profile = chosen[schedulerState.index % chosen.length];
  schedulerState.index++;
  schedulerState.lastRotate = Date.now();
  setActivity(profile.activity);
  log.info(`Scheduler: applied profile "${profile.name}"`);
  broadcast('automation-status', { mode: 'manual', schedulerProfile: profile.name });
}

let automationBusy = false;

// ---------------------------------------------------------------- Presence history + stats
// Tracks every distinct presence with duration — like a time tracker for your Discord.
let currentPresenceEntry = null;

function presenceKey(a) {
  return `${a.type || 0}|${a.details || ''}|${a.state || ''}`;
}

function recordPresenceStart(activity) {
  try {
    const key = presenceKey(activity);
    const now = Date.now();
    // Dedupe: keep-alive re-sends the same activity — don't spam history
    if (currentPresenceEntry && currentPresenceEntry.key === key) return;
    closeCurrentPresenceEntry(now);
    currentPresenceEntry = {
      key,
      details: (activity.details || '').slice(0, 128),
      state: (activity.state || '').slice(0, 128),
      type: activity.type || 0,
      startedAt: now,
    };
  } catch (e) { /* never crash tracking */ }
}

function closeCurrentPresenceEntry(now) {
  try {
    if (!currentPresenceEntry) return;
    currentPresenceEntry.durationMs = Math.max(0, now - currentPresenceEntry.startedAt);
    // Only keep entries that lasted at least 5s (skips flicker)
    if (currentPresenceEntry.durationMs >= 5000) {
      const history = store.get('presenceHistory', []);
      history.unshift(currentPresenceEntry);
      store.set('presenceHistory', history.slice(0, 200));
    }
    currentPresenceEntry = null;
  } catch (e) { /* ignore */ }
}

async function automationTick() {
  if (isQuitting || automationBusy) return;
  if (!rpcConnected) return;
  automationBusy = true;
  try {
    const a = automations;
    const idleSec = (powerMonitor.getSystemIdleTime && process.platform === 'win32') ? powerMonitor.getSystemIdleTime() : 0;
    const idleHit = a.idleDetect && idleSec >= (a.idleThresholdMin || 10) * 60;

    // ---- IDLE (highest priority) --------------------------------------
    if (idleHit && !automationState.isIdle) {
      if (automationState.mode === 'manual') automationState.savedManual = currentActivity;
      automationState.isIdle = true;
      automationState.mode = 'idle';
      setActivity({ details: a.idleActivity.details || 'Away', state: a.idleActivity.state || '', type: 0 });
      broadcast('automation-status', { mode: 'idle', isIdle: true });
    } else if (!idleHit && automationState.isIdle) {
      automationState.isIdle = false;
      automationState.mode = 'manual';
      automationState.gameMatchId = null;
      automationState.mediaTrackKey = null; // let game/media re-apply on next tick
      if (automationState.savedManual) {
        setActivity(automationState.savedManual);
        broadcast('automation-status', { mode: 'manual', isIdle: false });
      }
    }

    if (automationState.isIdle) return; // idle overrides everything

    // ---- GAME AUTO-DETECT ---------------------------------------------
    if (a.gameDetect && a.gameRules.length > 0) {
      const procs = await listRunningProcesses();
      const rule = a.gameRules.find((r) => r.process && procs.includes(r.process.toLowerCase()));
      if (rule && automationState.mode !== 'game') {
        if (automationState.mode === 'manual') automationState.savedManual = currentActivity;
        automationState.mode = 'game';
        automationState.gameMatchId = rule.id;
        automationState.gameStartedAt = Date.now();
        automationState.breakNotified = false;
        setActivity(buildRuleActivity(rule));
        log.info(`Automation: game detected — ${rule.process}`);
        broadcast('automation-status', { mode: 'game', game: rule.details || rule.process });
      } else if (!rule && automationState.mode === 'game') {
        automationState.mode = 'manual';
        automationState.gameMatchId = null;
        automationState.gameStartedAt = null;
        automationState.breakNotified = false;
        automationState.mediaTrackKey = null; // media re-applies next tick
        if (automationState.savedManual) {
          setActivity(automationState.savedManual);
          broadcast('automation-status', { mode: 'manual' });
        }
      }
    }

    // ---- HEALTH: gaming break reminder ---------------------------------
    if (a.breakReminderEnabled && automationState.mode === 'game' && automationState.gameStartedAt && !automationState.breakNotified) {
      const sessionMs = Date.now() - automationState.gameStartedAt;
      const limitMs = (a.breakReminderHours || 2) * 60 * 60 * 1000;
      if (sessionMs >= limitMs) {
        automationState.breakNotified = true;
        const hours = Math.floor(sessionMs / (60 * 60 * 1000));
        try {
          if (Notification.isSupported()) {
            const n = new Notification({
              title: '🎮 Gaming session check-in',
              body: `You've been gaming for ${hours} hour${hours === 1 ? '' : 's'} — time to stretch and hydrate!`,
              icon: assetPath('icon.png'),
            });
            n.show();
          }
        } catch (e) { /* ignore */ }
        log.info(`Break reminder fired after ${hours}h of gaming`);
      }
    }

    // ---- MEDIA NOW-PLAYING --------------------------------------------
    if (a.mediaDetect && automationState.mode !== 'game') {
      const track = await getNowPlaying();
      if (track && track.title !== automationState.mediaTrackKey) {
        if (automationState.mode === 'manual') automationState.savedManual = currentActivity;
        automationState.mediaTrackKey = track.title;
        automationState.mode = 'media';
        setActivity(buildMediaActivity(track));
        log.info(`Automation: now playing — ${track.title} by ${track.artist}`);
        broadcast('automation-status', { mode: 'media', track });
      } else if (!track && automationState.mode === 'media') {
        automationState.mode = 'manual';
        automationState.mediaTrackKey = null;
        if (automationState.savedManual) {
          setActivity(automationState.savedManual);
          broadcast('automation-status', { mode: 'manual' });
        }
      }
    }

    // ---- ACTIVE APP (what app/window is the user using) ----------------
    if (a.activeAppEnabled && automationState.mode !== 'game' && automationState.mode !== 'media') {
      const app = await getForegroundApp();
      // Ignore our own app and empty titles (desktop)
      if (app && app.process !== 'electron.exe' && app.title) {
        if (automationState.activeAppKey !== app.name) {
          if (automationState.mode === 'manual') automationState.savedManual = currentActivity;
          automationState.activeAppKey = app.name;
          automationState.mode = 'activeapp';
          setActivity(buildActiveAppActivity(app));
          broadcast('automation-status', { mode: 'activeapp', app: app.name });
        } else if (automationState.mode === 'activeapp' && automations.activeAppShowTitle) {
          // Same app but title may have changed (e.g. new browser tab)
          setActivity(buildActiveAppActivity(app));
        }
      } else if (!app && automationState.mode === 'activeapp') {
        automationState.mode = 'manual';
        automationState.activeAppKey = null;
        if (automationState.savedManual) {
          setActivity(automationState.savedManual);
          broadcast('automation-status', { mode: 'manual' });
        }
      }
    } else if (!a.activeAppEnabled && automationState.mode === 'activeapp') {
      automationState.mode = 'manual';
      automationState.activeAppKey = null;
      if (automationState.savedManual) setActivity(automationState.savedManual);
    }

    // ---- SCHEDULER (rotate profiles) ----------------------------------
    schedulerTick();

    // ---- TIME-BASED: schedule rules + rotating messages -----------------
    const sched = activeScheduleRule();
    if (sched && automationState.mode === 'manual' && timeSlotState.slot !== 'schedule') {
      timeSlotState.savedManual = currentActivity;
      timeSlotState.slot = 'schedule';
      automationState.mode = 'schedule';
      setActivity({ details: sched.details || 'Scheduled', state: sched.state || '', type: 0, largeImageKey: sched.largeImageKey || null });
      log.info(`Automation: schedule active — ${sched.details}`);
      broadcast('automation-status', { mode: 'schedule', schedule: sched.details });
    } else if (!sched && timeSlotState.slot === 'schedule') {
      timeSlotState.slot = null;
      automationState.mode = 'manual';
      if (timeSlotState.savedManual) {
        setActivity(timeSlotState.savedManual);
        broadcast('automation-status', { mode: 'manual' });
      }
    }

    // Rotating custom messages (only when nothing else is active)
    const rotActive = automations.rotationEnabled && automationState.mode === 'manual';
    if (rotActive) {
      const messages = String(automations.rotationMessages || '').split('\n').map((m) => m.trim()).filter(Boolean);
      if (messages.length > 0) {
        const intervalMs = (automations.rotationIntervalMin || 15) * 60 * 1000;
        if (Date.now() - timeSlotState.lastRotate >= intervalMs) {
          const msg = messages[timeSlotState.rotationIndex % messages.length];
          timeSlotState.rotationIndex++;
          timeSlotState.lastRotate = Date.now();
          if (timeSlotState.slot !== 'rotation') timeSlotState.savedManual = currentActivity;
          timeSlotState.slot = 'rotation';
          automationState.mode = 'rotation';
          setActivity({ details: msg.slice(0, 128), state: '', type: 0 });
          broadcast('automation-status', { mode: 'rotation', message: msg });
        }
      }
    } else if (timeSlotState.slot === 'rotation' && automationState.mode === 'rotation') {
      timeSlotState.slot = null;
      automationState.mode = 'manual';
      if (timeSlotState.savedManual) {
        setActivity(timeSlotState.savedManual);
        broadcast('automation-status', { mode: 'manual' });
      }
    }

    // ---- AMBIENT (weather / system stats) -----------------------------
    const ambientWanted = (a.weatherEnabled || a.statsEnabled) && automationState.mode === 'manual';
    if (ambientWanted) {
      const now = Date.now();
      if (a.weatherEnabled && now - ambientState.lastWeatherFetch > 15 * 60 * 1000) {
        ambientState.lastWeatherFetch = now;
        ambientState.weather = await fetchWeather();
      }
      if (a.statsEnabled && now - ambientState.lastStatsFetch > 60 * 1000) {
        ambientState.lastStatsFetch = now;
        ambientState.stats = await fetchStats();
      }
      const ambient = buildAmbientActivity();
      if (ambient) {
        if (!ambientState.applied && automationState.mode === 'manual') {
          automationState.savedManual = currentActivity;
        }
        ambientState.applied = true;
        automationState.mode = 'ambient';
        setActivity(ambient);
      }
    } else if (ambientState.applied && automationState.mode === 'ambient') {
      ambientState.applied = false;
      automationState.mode = 'manual';
      if (automationState.savedManual) setActivity(automationState.savedManual);
    }
  } catch (err) {
    log.warn('Automation tick error (non-fatal):', err.message);
  } finally {
    automationBusy = false;
  }
}

// ---------------------------------------------------------------- broadcast
function broadcast(channel, data) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(channel, data);
  }
}

// ---------------------------------------------------------------- tray
function createTray() {
  const trayPath = assetPath('tray.png');
  const trayImage = trayPath ? nativeImage.createFromPath(trayPath) : nativeImage.createEmpty();

  tray = new Tray(trayImage);
  tray.setToolTip('Wicked RP');

  const updateTrayMenu = () => {
    // Quick presets in the tray — apply without opening the app
    let presetItems = [];
    try {
      presetItems = loadPresets().slice(0, 8).map((p) => ({
        label: `▶ ${p.name}`,
        click: () => {
          if (rpcConnected) {
            setActivity({ ...p, type: 0 });
            broadcast('presence-updated', { activity: p });
          }
        },
      }));
    } catch (e) { /* ignore */ }

    const template = [
      { label: 'Show Wicked RP', click: () => { if (mainWindow) mainWindow.show(); } },
      { type: 'separator' },
      { label: rpcConnected ? 'Disconnect Discord' : 'Connect Discord', click: () => {
          if (rpcConnected) disconnectDiscord();
          else connectDiscord(store.get('discordAppId', DEFAULT_DISCORD_APP_ID));
        }},
      { type: 'separator' },
      { label: 'Quick Presence', submenu: presetItems.length ? presetItems : [{ label: 'No presets', enabled: false }] },
      { type: 'separator' },
      { label: 'Media Manager', click: () => { if (mainWindow) { mainWindow.show(); mainWindow.webContents.send('navigate-to', 'media'); } } },
      { label: 'Profiles', click: () => { if (mainWindow) { mainWindow.show(); mainWindow.webContents.send('navigate-to', 'profiles'); } } },
      { type: 'separator' },
      { label: 'Quit', click: () => { isQuitting = true; app.quit(); } },
    ];
    tray.setContextMenu(Menu.buildFromTemplate(template));
  };

  updateTrayMenu();

  ipcMain.on('update-tray-menu', () => {
    updateTrayMenu();
  });

  tray.on('double-click', () => {
    if (mainWindow) mainWindow.show();
  });
}

// ---------------------------------------------------------------- app lifecycle
app.whenReady().then(async () => {
  startMediaServer();
  createMainWindow();
  createTray();

  const savedAppId = store.get('discordAppId', DEFAULT_DISCORD_APP_ID);
  const savedType = store.get('selectedDiscordType', 'discord');

  // Auto-detect and connect to Discord (never crash the app on RPC errors)
  try {
    const instances = await getDiscordInstances();
    if (instances.length > 0) {
      // PREFER stable Discord over PTB/Canary — user can switch in the UI
      const stable = instances.find((i) => i.id === 'discord');
      const typeToConnect = stable ? 'discord' : (instances.find((i) => i.id === savedType) ? savedType : instances[0].id);
      connectDiscord(typeToConnect, savedAppId);
    } else {
      log.info('No Discord instances detected. Will auto-connect when Discord starts.');
    }
  } catch (err) {
    log.error('Auto-connect failed (app continues running):', err.message);
  }

  // Continuously monitor for Discord — auto-connect as soon as it opens
  setInterval(async () => {
    if (isQuitting) return;
    try {
      const instances = await getDiscordInstances();
      const runningIds = instances.map((i) => i.id);
      // Tell the renderer which Discords are open
      broadcast('discord-instances', { running: runningIds, connected: getConnectedInstances() });

      // If a Discord is open but we're not connected, connect automatically
      // (skip types that recently failed login — 60s backoff, no spam)
      if (activeDiscordTypes.length === 0 && runningIds.length > 0) {
        const now = Date.now();
        const candidates = runningIds.filter((t) => !loginFailures[t] || loginFailures[t] < now);
        if (candidates.length > 0) {
          const typeToConnect = candidates.includes(savedType) ? savedType : candidates[0];
          connectDiscord(typeToConnect, store.get('discordAppId', DEFAULT_DISCORD_APP_ID));
        }
      }
      // Clean up dead connections (Discord closed but event didn't fire)
      for (const type of [...activeDiscordTypes]) {
        if (!runningIds.includes(type)) {
          disconnectDiscord(type);
        }
      }
      // Automations: idle presence, game auto-detect, media now-playing
      await automationTick();
    } catch (err) {
      // Never crash from monitoring
    }
  }, 5000);

  // Presence keep-alive (Vencord-style): re-send activity every 5 minutes so it never drops
  setInterval(() => {
    if (isQuitting) return;
    try {
      if (currentActivity && rpcConnected) {
        setActivity(currentActivity);
        log.info('Presence keep-alive re-sent');
      }
    } catch (err) {
      // ignore
    }
  }, 5 * 60 * 1000);

  // Pomodoro phase checker (1s tick — switches phases at boundaries)
  setInterval(() => {
    try { pomodoroTick(); } catch (e) { /* never crash */ }
  }, 1000);

  registerGlobalShortcuts();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

// Global crash protection — log and keep running
process.on('unhandledRejection', (reason) => {
  log.error('Unhandled rejection (app continues running):', reason);
});
process.on('uncaughtException', (err) => {
  log.error('Uncaught exception (app continues running):', err.message);
});

app.on('window-all-closed', (e) => {
  if (process.platform !== 'darwin') {
    e.preventDefault();
  }
});

app.on('before-quit', () => {
  isQuitting = true;
  if (globalShortcutsRegistered) {
    globalShortcut.unregisterAll();
    globalShortcutsRegistered = false;
  }
  stopMediaServer();
  disconnectDiscord();
});
function registerGlobalShortcuts() {
  if (globalShortcutsRegistered) return;
  try {
    // Ctrl+Alt+1..5 — apply preset 1..5 from anywhere (Vencord-style quick switching)
    for (let i = 1; i <= 5; i++) {
      globalShortcut.register(`CommandOrControl+Alt+${i}`, () => {
        try {
          const presets = loadPresets();
          const p = presets[i - 1];
          if (p && rpcConnected) {
            setActivity({ ...p, type: 0 });
            broadcast('presence-updated', { activity: p });
          }
        } catch (e) { /* ignore */ }
      });
    }
    globalShortcutsRegistered = true;
    log.info('Global hotkeys registered: Ctrl+Alt+1..5 apply presets');
  } catch (e) { log.warn('Failed to register global shortcuts:', e.message); }
}

// ---------------------------------------------------------------- presets
function loadPresets() {
  try {
    if (fs.existsSync(PRESETS_FILE)) {
      return JSON.parse(fs.readFileSync(PRESETS_FILE, 'utf8'));
    }
  } catch (e) { /* ignore */ }
  return [
    { id: 'gaming', emoji: '🎮', name: 'Gaming', type: 0, details: 'Gaming', state: 'Playing an epic game', largeImageKey: null },
    { id: 'streaming', emoji: '🔴', name: 'Streaming', type: 1, details: 'Streaming', state: 'Live on Twitch', largeImageKey: null },
    { id: 'music', emoji: '🎵', name: 'Music', type: 2, details: 'Listening to Music', state: 'Favorite playlist', largeImageKey: null },
    { id: 'watching', emoji: '📺', name: 'Watching', type: 3, details: 'Watching', state: 'Great movie', largeImageKey: null },
    { id: 'working', emoji: '💼', name: 'Working', type: 0, details: 'Working', state: 'Being productive', largeImageKey: null },
    { id: 'coding', emoji: '💻', name: 'Coding', type: 0, details: 'Visual Studio Code', state: 'Shipping features', largeImageKey: null },
    { id: 'studying', emoji: '📚', name: 'Studying', type: 0, details: 'Studying', state: 'Knowledge grinding', largeImageKey: null },
    { id: 'meeting', emoji: '🗣️', name: 'In a Meeting', type: 0, details: 'Discord', state: 'Voice channel — do not disturb', largeImageKey: null },
    { id: 'art', emoji: '🎨', name: 'Making Art', type: 0, details: 'Photoshop', state: 'Creating something cool', largeImageKey: null },
    { id: 'reading', emoji: '📖', name: 'Reading', type: 0, details: 'Reading a book', state: 'Cozy mode', largeImageKey: null },
    { id: 'gym', emoji: '🏋️', name: 'At the Gym', type: 0, details: 'Working out', state: 'No pain no gain', largeImageKey: null },
    { id: 'cooking', emoji: '🍳', name: 'Cooking', type: 0, details: 'Cooking', state: 'Chef mode', largeImageKey: null },
    { id: 'browsing', emoji: '🌐', name: 'Browsing', type: 3, details: 'Google Chrome', state: 'Down the rabbit hole', largeImageKey: null },
    { id: 'chilling', emoji: '😎', name: 'Chilling', type: 3, details: 'Chilling', state: 'Doing nothing, professionally', largeImageKey: null },
  ];
}

function savePresets(presets) {
  try {
    fs.writeFileSync(PRESETS_FILE, JSON.stringify(presets, null, 2));
  } catch (e) { log.error('Failed to save presets:', e.message); }
}

// ---------------------------------------------------------------- IPC handlers
ipcMain.handle('get-stored-settings', async () => {
  return {
    discordAppId: store.get('discordAppId', DEFAULT_DISCORD_APP_ID),
    profiles: store.get('profiles', []),
    activeProfile: store.get('activeProfile', null),
    startOnBoot: store.get('startOnBoot', false),
    minimizeToTray: store.get('minimizeToTray', true),
    autoApply: store.get('autoApply', true),
    theme: store.get('theme', 'dark'),
    language: store.get('language', 'en'),
    accentColor: store.get('accentColor', null),
    mediaList: getMediaList(),
    appVersion: APP_VERSION,
  };
});

ipcMain.handle('save-settings', async (event, settings) => {
  if (settings.discordAppId !== undefined) store.set('discordAppId', settings.discordAppId);
  if (settings.profiles !== undefined) store.set('profiles', settings.profiles);
  if (settings.activeProfile !== undefined) store.set('activeProfile', settings.activeProfile);
  if (settings.startOnBoot !== undefined) {
    store.set('startOnBoot', settings.startOnBoot);
    app.setLoginItemSettings({ openAtLogin: settings.startOnBoot });
  }
  if (settings.minimizeToTray !== undefined) store.set('minimizeToTray', settings.minimizeToTray);
  if (settings.autoApply !== undefined) store.set('autoApply', settings.autoApply);
  if (settings.theme !== undefined) store.set('theme', settings.theme);
  if (settings.language !== undefined) store.set('language', settings.language);
  if (settings.accentColor !== undefined) store.set('accentColor', settings.accentColor);
  return { success: true };
});

ipcMain.handle('set-presence', async (event, activity) => {
  setActivity(activity);
  broadcast('presence-updated', { activity });
  return { success: true };
});

ipcMain.handle('clear-presence', async (event) => {
  clearActivity();
  broadcast('presence-cleared');
  return { success: true };
});

ipcMain.handle('connect-discord', async (event, { discordType, appId }) => {
  const targetType = discordType || store.get('selectedDiscordType', 'discord');
  const targetAppId = appId || store.get('discordAppId', DEFAULT_DISCORD_APP_ID);
  connectDiscord(targetType, targetAppId);
  return { success: true };
});

ipcMain.handle('disconnect-discord', async (event, discordType) => {
  disconnectDiscord(discordType);
  return { success: true };
});

ipcMain.handle('get-discord-instances', async (event) => {
  return getDiscordInstances();
});

ipcMain.handle('get-connected-instances', async (event) => {
  return getConnectedInstances();
});

ipcMain.handle('get-automations', async () => {
  return automations;
});

ipcMain.handle('save-automations', async (event, auto) => {
  automations = { ...automations, ...auto };
  // Reset automation state so new settings take effect on next tick
  automationState.gameMatchId = null;
  automationState.mediaTrackKey = null;
  saveAutomationsStore();
  return { success: true };
});

ipcMain.handle('get-now-playing', async () => {
  return getNowPlaying();
});

ipcMain.handle('get-automation-status', async () => {
  return { mode: automationState.mode, isIdle: automationState.isIdle };
});

ipcMain.handle('get-presence-history', async () => {
  const history = store.get('presenceHistory', []);
  const now = Date.now();
  const all = [...history];
  if (currentPresenceEntry) {
    all.unshift({ ...currentPresenceEntry, durationMs: now - currentPresenceEntry.startedAt, live: true });
  }
  return { history: all.slice(0, 100) };
});

ipcMain.handle('clear-presence-history', async () => {
  store.set('presenceHistory', []);
  currentPresenceEntry = null;
  return { success: true };
});

ipcMain.handle('export-all', async () => {
  try {
    return {
      success: true,
      savedAt: new Date().toISOString(),
      app: 'Wicked RP',
      version: APP_VERSION,
      settings: store.store,
      presets: loadPresets(),
    };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('import-all', async (event, data) => {
  try {
    if (!data || typeof data !== 'object') return { success: false, error: 'Invalid backup' };
    if (data.settings && typeof data.settings === 'object') {
      for (const [k, v] of Object.entries(data.settings)) {
        store.set(k, v);
      }
    }
    if (Array.isArray(data.presets)) savePresets(data.presets);
    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('reset-defaults', async () => {
  try {
    store.clear();
    return { success: true };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('start-pomodoro', async (event, config) => {
  startPomodoro(config);
  return { success: true, status: getPomodoroStatus() };
});

ipcMain.handle('stop-pomodoro', async () => {
  stopPomodoro();
  return { success: true, status: getPomodoroStatus() };
});

ipcMain.handle('get-pomodoro-status', async () => {
  return getPomodoroStatus();
});

ipcMain.handle('test-connection', async (event, { discordType, appId }) => {
  const targetType = discordType || store.get('selectedDiscordType', 'discord');
  const targetAppId = appId || store.get('discordAppId', DEFAULT_DISCORD_APP_ID);
  
  // Check if Discord is running
  const instances = await getDiscordInstances();
  const running = instances.find((i) => i.id === targetType);
  if (!running) {
    return { success: false, error: `${targetType.charAt(0).toUpperCase() + targetType.slice(1)} is not running. Please start Discord first.` };
  }

  // Try to connect
  try {
    const clientData = rpcClients[targetType];
    if (clientData && clientData.connected) {
      return { success: true, message: 'Already connected to Discord!' };
    }
    
    // Attempt a temporary connection
    connectDiscord(targetType, targetAppId);
    
    // Wait briefly to see if it connects
    await new Promise((resolve) => setTimeout(resolve, 2000));
    
    const updated = rpcClients[targetType];
    if (updated && updated.connected) {
      return { success: true, message: 'Connection successful!' };
    }
    
    return { success: false, error: 'Connection timed out. Make sure Discord is running and try again.' };
  } catch (err) {
    return { success: false, error: err.message };
  }
});

ipcMain.handle('copy-image-key', async (event, filename) => {
  // Return the filename as the image key (without extension for Discord asset key)
  const key = filename.replace(/\.[^/.]+$/, ''); // Remove extension
  return { success: true, key, filename };
});

ipcMain.handle('save-selected-discord-type', async (event, discordType) => {
  store.set('selectedDiscordType', discordType);
  return { success: true };
});

ipcMain.handle('open-url', async (event, url) => {
  await shell.openExternal(url);
  return { success: true };
});

ipcMain.handle('get-media-list', async (event) => {
  return getMediaList();
});

ipcMain.handle('delete-media', async (event, filename) => {
  try {
    const filePath = path.join(MEDIA_DIR, filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return { success: true };
    }
    return { success: false, error: 'File not found' };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('get-presets', async (event) => {
  return loadPresets();
});

ipcMain.handle('save-presets', async (event, presets) => {
  savePresets(presets);
  return { success: true };
});

ipcMain.handle('export-profiles', async (event) => {
  try {
    const settings = store.store;
    const profiles = settings.profiles || [];
    const activeProfile = settings.activeProfile || null;
    return { success: true, profiles, activeProfile, exportedAt: new Date().toISOString(), version: APP_VERSION };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('import-profiles', async (event, data) => {
  try {
    if (!data || !Array.isArray(data.profiles)) {
      return { success: false, error: 'Invalid import data' };
    }
    const existing = store.get('profiles', []);
    const merged = [...existing, ...data.profiles];
    store.set('profiles', merged);
    if (data.activeProfile) store.set('activeProfile', data.activeProfile);
    return { success: true, imported: data.profiles.length };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.on('minimize-to-tray', () => {
  if (mainWindow) mainWindow.hide();
});

ipcMain.on('navigate-to', (event, view) => {
  if (mainWindow) mainWindow.webContents.send('navigate-to', view);
});
