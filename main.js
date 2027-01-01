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
const core = require('./lib/core');
const features = require('./lib/features');
const accounts = require('./lib/accounts');
const { DiscordIpcClient, pickPipe, PipeAllocator } = require('./lib/discord-ipc');
const { presenceHealth } = require('./lib/health');
const mediaPresence = require('./lib/media-presence');
const more = require('./lib/more');
const music = require('./lib/music');
const harvest = require('./lib/harvest');
const nowPlaying = require('./lib/nowplaying');
const harvest2 = require('./lib/harvest2');
const harvest3 = require('./lib/harvest3');
const harvest4 = require('./lib/harvest4');
const harvest5 = require('./lib/harvest5');
const soundboard = require('./lib/soundboard');
const profileCustom = require('./lib/profile-custom');
const vfx = require('./lib/vfx');
const updatesLib = require('./lib/updates');
const gaps = require('./lib/gaps');
const { execFile } = require('child_process');

const store = new Store();
if (!app.requestSingleInstanceLock()) { app.quit(); }
app.on('second-instance', () => { if (!mainWindow) createMainWindow(); else { if (mainWindow.isMinimized()) mainWindow.restore(); mainWindow.show(); mainWindow.focus(); } });

// ---------------------------------------------------------------- constants
const DEFAULT_DISCORD_APP_ID = '1573677093601017927';
const APP_VERSION = require('./package.json').version;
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
const pipeAllocator = new PipeAllocator(); // pipe -> discordType, claimed synchronously
let connectChain = Promise.resolve();     // serialize connects: one client at a time

// ---------------------------------------------------------------- Discord detection
const DISCORD_INSTANCES = [
  { id: 'discord', name: 'Discord', processName: 'Discord.exe', pipeBase: '\\\\?\\pipe\\discord-ipc-' },
  { id: 'discordptb', name: 'Discord PTB', processName: 'DiscordPTB.exe', pipeBase: '\\\\?\\pipe\\discord-ipc-' },
  { id: 'discordcanary', name: 'Discord Canary', processName: 'DiscordCanary.exe', pipeBase: '\\\\?\\pipe\\discord-ipc-' },
  { id: 'discorddevelopment', name: 'Discord Development', processName: 'DiscordDevelopment.exe', pipeBase: '\\\\?\\pipe\\discord-ipc-' },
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
    socket.connect(pipeBase + pipeNum, () => {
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

async function probeAvailablePipes(inst, exclude = new Set()) {
  const available = [];
  for (let i = 0; i < 10; i++) {
    if (exclude.has(i) || pipeAllocator.ownerOf(i)) continue;
    try { await tryPipeConnect(inst.pipeBase, i); available.push(i); } catch (e) { /* not listening */ }
  }
  return available;
}

// ---------------------------------------------------------------- media server
function startMediaServer() {
  if (mediaServer) return;

  mediaServer = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${MEDIA_PORT}`);
    const pathname = url.pathname;
    const cors = {
      'Access-Control-Allow-Origin': 'http://127.0.0.1',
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

    const readBody = () => new Promise((resolve) => { let body=''; let size=0; req.on('data',(c)=>{size+=c.length; if(size>65536){req.destroy(); resolve({}); return;} body+=c;}); req.on('end',()=>{try{resolve(JSON.parse(body||'{}'));}catch{resolve({});}}); });

    // ---------------- Local HTTP API ----------------
    if (enhancements.apiTokenEnabled && req.method==='POST' && !features.tokenOk(req.headers['x-wicked-token'],enhancements.apiToken)) return sendJson(401,{success:false,error:'Missing/invalid X-Wicked-Token'});
    try {
      if (pathname === '/api/status' && req.method === 'GET') {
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
      if (pathname === '/api/health' && req.method==='GET') return sendJson(200,{ok:true,app:'Wicked RP',version:APP_VERSION});
      if (pathname === '/api/templates' && req.method==='GET') return sendJson(200,{templates:features.TEMPLATES});
      if (pathname === '/api/stats' && req.method==='GET') return sendJson(200,core.summarizeHistory(store.get('presenceHistory',[])));
      if (pathname === '/api/template/apply' && req.method==='POST') { const body=await readBody(); const t=features.TEMPLATES.find(x=>x.id===body.id); if(!t)return sendJson(404,{success:false,error:'template not found'}); setActivity(t.activity); return sendJson(200,{success:true,applied:t.id}); }
      if (pathname === '/api/browser-media' && req.method === 'POST') {
        const body = await readBody();
        const activity = gaps.browserSyncPresence(body);
        if (!activity) return sendJson(400, { success: false, error: 'No presence built (incognito/private or empty payload)' });
        setActivity(activity);
        return sendJson(200, { success: true, activity });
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
  const st=document.getElementById('st'); st.textContent=j.connected?('● Connected as @'+((j.user&&j.user.displayName)||'?')+' · Mode: '+j.mode+' · '+(j.activity?('Now: '+(j.activity.details||j.activity.state||'')):'No activity set')):'● Disconnected — open Discord and Wicked RP will auto-connect'; st.className=j.connected?'st on':'st';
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
    let decoded=''; try{decoded=decodeURIComponent(url.pathname.replace(/^\//,''));}catch{res.writeHead(400);res.end('Bad path');return;} const filePath=core.safeJoin(MEDIA_DIR,decoded); if(!filePath){res.writeHead(403);res.end('Forbidden');return;}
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
    return files.filter((f)=>{try{return fs.statSync(path.join(MEDIA_DIR,f)).isFile()&&!f.startsWith('.');}catch{return false;}}).map((f) => {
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
  const rawState=getWindowState(); const state={x:Number.isFinite(rawState.x)?rawState.x:undefined,y:Number.isFinite(rawState.y)?rawState.y:undefined,width:core.clamp(Number(rawState.width)||1100,850,4000),height:core.clamp(Number(rawState.height)||760,550,3000),maximized:!!rawState.maximized};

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
    // Start minimised to tray (off by default): first window only, tray icon opens it.
    if (!(store.get('startMinimised', false) && !global.__wickedRpShownOnce)) mainWindow.show();
    global.__wickedRpShownOnce = true;
  });

  mainWindow.on('close', (e) => { if (!isQuitting && store.get('minimizeToTray', true)) { e.preventDefault(); mainWindow.hide(); } });
  mainWindow.on('closed', () => { mainWindow = null; });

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
  const inst = DISCORD_INSTANCES.find((i) => i.id === discordType);
  if (!inst || !core.isAppId(appId)) { log.error(`Invalid Discord connection request: ${discordType}`); return null; }
  if (connectingTypes[discordType]) return rpcClients[discordType] || null;
  connectingTypes[discordType] = true;
  if (!rpcClients[discordType]) rpcClients[discordType] = { client: null, connected: false, appId, user: null, pipeNum: null };
  rpcClients[discordType].appId = appId;
  // Serialize: Stable, PTB and Canary must claim pipes one at a time.
  // Connecting them concurrently is what made all three read pipe 0 and
  // show the same account three times.
  connectChain = connectChain.then(() => connectDiscordAttempt(discordType, appId, inst, new Set()))
    .catch((err) => log.error(`Connect chain error for ${discordType}:`, err.message));
  return rpcClients[discordType];
}

async function connectDiscordAttempt(discordType, appId, inst, triedPipes) {
  const available = await probeAvailablePipes(inst, triedPipes);
  const pipeNum = pipeAllocator.claim(discordType, available);
  if (pipeNum === null) {
    log.error(`No available IPC pipe for ${discordType} (tried: ${[...triedPipes].join(',') || 'none'})`);
    broadcast('rpc-error', { message: `No IPC pipe available for ${inst.name}`, discordType });
    loginFailures[discordType] = Date.now() + 60000;
    delete connectingTypes[discordType];
    return;
  }
  const client = new DiscordIpcClient();
  rpcClients[discordType] = { client, connected: false, appId, user: null, pipeNum };
  let settled = false;
  client.on('ready', () => {
    const user = client.user ? {
      id: client.user.id,
      username: client.user.username,
      discriminator: client.user.discriminator || '0',
      displayName: client.user.displayName || client.user.globalName || client.user.username,
    } : null;
    // Dedupe by user id: same account on another pipe means this pipe is
    // not a distinct client — drop it and try the next pipe.
    const dupe = user && Object.entries(rpcClients).find(([t, c]) =>
      t !== discordType && c.connected && c.user && String(c.user.id) === String(user.id));
    if (dupe) {
      log.warn(`${discordType} pipe ${pipeNum} is duplicate account @${user.username} (already on ${dupe[0]} pipe ${dupe[1].pipeNum}); trying next pipe`);
      settled = true;
      try { client.destroy(); } catch (e) {}
      pipeAllocator.releasePipe(pipeNum, discordType);
      triedPipes.add(pipeNum);
      rpcClients[discordType] = { client: null, connected: false, appId, user: null, pipeNum: null };
      connectDiscordAttempt(discordType, appId, inst, triedPipes)
        .catch((err) => { delete connectingTypes[discordType]; log.error(`Duplicate-pipe retry failed for ${discordType}:`, err.message); });
      return;
    }
    settled = true;
    if (rpcClients[discordType]) { rpcClients[discordType].connected = true; rpcClients[discordType].user = user; }
    resetReconnect();
    rpcConnected = true;
    delete connectingTypes[discordType];
    delete loginFailures[discordType];
    if (!activeDiscordTypes.includes(discordType)) activeDiscordTypes.push(discordType);
    log.info(`Discord RPC ready for ${discordType} on pipe ${pipeNum}${user ? ` as ${user.displayName} (@${user.username})` : ''}`);
    broadcast('rpc-status', { connected: true, discordType, appId, user, instances: getConnectedInstances(), sync: getAccountSync() });
    if (currentActivity && accounts.applyTargets(getConnectedInstances(), getSelectedIds(), store.get('applyAllAccounts', false) === true).includes(discordType)) {
      setActivity(currentActivity, discordType).catch(() => {});
    }
  });
  client.on('disconnected', () => {
    if (!settled) return; // duplicate-retry path handles its own cleanup
    if (rpcClients[discordType] && rpcClients[discordType].client === client) {
      rpcClients[discordType].connected = false;
      pipeAllocator.releasePipe(pipeNum, discordType);
    }
    delete connectingTypes[discordType];
    activeDiscordTypes = activeDiscordTypes.filter((t) => t !== discordType);
    log.warn(`Discord RPC disconnected for ${discordType} (pipe ${pipeNum})`);
    rpcConnected = activeDiscordTypes.length > 0;
    broadcast('rpc-status', { connected: rpcConnected, discordType, instances: getConnectedInstances() });
    scheduleReconnect();
  });
  client.on('error', (err) => {
    log.error(`Discord RPC error for ${discordType} pipe ${pipeNum}:`, err.message);
  });
  try {
    await client.login({ clientId: appId, pipe: pipeNum });
  } catch (err) {
    if (settled) return;
    settled = true;
    log.error(`Failed to login to Discord RPC for ${discordType} pipe ${pipeNum}:`, err.message);
    broadcast('rpc-error', { message: err.message, discordType });
    loginFailures[discordType] = Date.now() + 60000;
    delete connectingTypes[discordType];
    pipeAllocator.releasePipe(pipeNum, discordType);
    if (rpcClients[discordType]) rpcClients[discordType].connected = false;
    broadcast('rpc-status', { connected: activeDiscordTypes.length > 0, instances: getConnectedInstances() });
  }
}

function getConnectedInstances() {
  const list = activeDiscordTypes.map((t) => {
    const inst = DISCORD_INSTANCES.find((i) => i.id === t);
    const user = rpcClients[t]?.user || null;
    const pipe = rpcClients[t]?.pipeNum ?? null;
    return { id: t, name: inst ? inst.name : t, connected: rpcClients[t]?.connected || false, pipe, user, label: accounts.accountLabel({ name: inst ? inst.name : t, user, pipe }) };
  });
  return accounts.registry(list);
}

function getSelectedIds() {
  return accounts.normalizeSelectedIds(store.get('selectedDiscordTypes', null), store.get('selectedDiscordType', 'discord'));
}
function saveSelection(ids, primaryId) {
  const primary = accounts.isClientId(primaryId) ? primaryId : store.get('selectedDiscordType', 'discord');
  let selected = accounts.normalizeSelectedIds(ids, primary);
  if (!selected.includes(primary)) selected = [primary, ...selected];
  store.set('selectedDiscordTypes', selected);
  store.set('selectedDiscordType', primary);
  return { selectedIds: selected, primaryId: primary };
}
async function getAccountSync() {
  const running = await getDiscordInstances().catch(() => []);
  return accounts.accountSync(running, getConnectedInstances(), getSelectedIds(),
    store.get('selectedDiscordType', 'discord'), store.get('applyAllAccounts', false) === true);
}
function broadcastSync(sync) {
  broadcast('discord-instances', { running: sync.accounts.filter(a => a.running).map(a => a.id),
    connected: getConnectedInstances(), sync });
}

async function setActivity(activity, discordType = null, opts = {}) {
  activity = core.sanitizeActivity(activity);
  currentActivity = activity;
  recordPresenceStart(activity);
  // Presence only ever goes to selected accounts (or all, if that
  // explicit toggle is on) — never silently to a different account.
  const typesToUpdate = discordType ? [discordType]
    : accounts.applyTargets(getConnectedInstances(), getSelectedIds(), store.get('applyAllAccounts', false) === true);
  const applied = [];
  for (const type of typesToUpdate) {
    const clientData = rpcClients[type];
    if (!clientData || !clientData.connected || !clientData.client) continue;
    try {
      await clientData.client.setActivity(core.rpcActivity(activity));
      applied.push(type);
      log.info(`Presence applied to ${type} pipe ${clientData.pipeNum} as @${clientData.user?.username || '?'}: ${activity.details || activity.state}`);
    } catch (err) {
      log.error(`Failed to set activity for ${type}:`, err.message);
      broadcast('rpc-error', { message: err.message, discordType: type });
      throw err;
    }
  }
  if (!applied.length && opts.requireConnected) {
    throw new Error('Not connected to Discord yet — open Discord, wait for the account to show, then Apply again. Presence is saved and will apply on connect.');
  }
  return { applied };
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
  if (!discordType) clearActivity();
  else { const cd=rpcClients[discordType]; if(cd&&cd.connected&&cd.client) cd.client.clearActivity().catch(()=>{}); }
  const types = discordType ? [discordType] : [...activeDiscordTypes];
  for (const type of types) {
    const clientData = rpcClients[type];
    if (clientData && clientData.client) {
      try { clientData.client.destroy(); } catch (e) { /* ignore */ }
      clientData.connected = false;
      pipeAllocator.release(type);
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
  mediaShareButton: false, // opt-in: YouTube share pills on detected now-playing
  mediaAppMode: 'all',        // all | allow (only listed apps) | block (all but listed)
  mediaAppList: '',           // one app per line/comma: Spotify, Chrome, VLC...
  mediaShowPaused: false,     // opt-in: keep presence when paused (⏸ Paused)
  mediaLyrics: false,         // opt-in: synced lyrics line via LRCLIB (free, no key)
  mediaExcludeSongs: '',      // songs that never show (one per line, * wildcards)
  mediaPlayerOverrides: '',   // per-player: Spotify: paused=off; lyrics=off
  mediaPodcastMode: 'show',   // show (🎙️ labelled) | hide | only
  mediaStickyPaused: false,   // opt-in: pin paused song to profile
  mediaStickyMinutes: 0,      // 0 = until something else plays
  mediaAnimatedArtwork: false,// opt-in: animated cover overrides (GIF/WebP)
  mediaArtworkOverrides: '',  // Artist - Title = https://.../cover.gif
  mediaCoverArt: false,       // opt-in: keyless cover lookup iTunes/Deezer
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

automations = { mediaAppMode: 'all', mediaAppList: '', mediaShowPaused: false, mediaLyrics: false, mediaExcludeSongs: '', mediaPlayerOverrides: '', mediaPodcastMode: 'show', mediaStickyPaused: false, mediaStickyMinutes: 0, mediaAnimatedArtwork: false, mediaArtworkOverrides: '', mediaCoverArt: false, ...automations };
let schedulerState = { index: 0, lastRotate: 0, primed:false };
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

let enhancements = store.get('enhancements', { enabled:true, animatedRotationEnabled:false, animatedRotationMin:5, animatedUrls:'', apiTokenEnabled:false, apiToken:'', webhookUrl:'', webhookEnabled:false, customCss:'', hotkeys:{toggle:'CommandOrControl+Alt+R',clear:'CommandOrControl+Alt+C'}, codingPresenceEnabled:false, codingTemplate:'💻 {app} — {title}' });
let animatedState={index:0,last:0};
function saveEnhancements(){store.set('enhancements',enhancements);}
async function fireWebhook(event,payload){if(!enhancements.webhookEnabled||!core.isHttpUrl(enhancements.webhookUrl))return{success:false,error:'Webhook off or invalid URL'};
 try{const r=await fetch(enhancements.webhookUrl,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({app:'Wicked RP',event,at:new Date().toISOString(),payload}),signal:AbortSignal.timeout(8000)});return{success:r.ok,status:r.status};}catch(e){return{success:false,error:e.message};}}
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

function mediaSettingsFor(track) {
  return harvest2.resolvePlayerSettings({
    showPaused: automations.mediaShowPaused || automations.mediaStickyPaused,
    lyrics: automations.mediaLyrics, share: automations.mediaShareButton,
    artwork: automations.mediaAnimatedArtwork, cover: automations.mediaCoverArt,
    podcast: true, // per-player podcast=off hides podcasts for that player; global mode handled in pick filter
    template: automations.mediaTemplate,
  }, track, automations.mediaPlayerOverrides);
}
function buildMediaActivity(track, lyricsLine = '', artworkUrl = null) {
  const ps = mediaSettingsFor(track);
  return nowPlaying.buildNowPlayingActivity(track, {
    template: ps.template,
    useStateArtist: automations.mediaUseStateArtist,
    shareButton: ps.share,
    lyricsLine,
    podcast: harvest2.isPodcast(track),
    displayName: ps.displayName,
    pausedLabel: harvest2.pausedForLabel(track, lastMedia.pausedSince),
    artworkUrl,
  });
}
// Keyless cover art (iTunes -> Deezer), opt-in only, cached per track.
let coverCache = { key: null, url: null };
async function fetchCoverArt(track) {
  const key = `${track.title}|${track.artist}`;
  if (coverCache.key === key) return coverCache.url;
  coverCache = { key, url: null };
  for (const url of harvest2.coverLookupUrls(track)) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Wicked-RP (Discord Rich Presence)' }, signal: AbortSignal.timeout(6000) });
      if (!r.ok) continue;
      const cover = harvest2.parseCoverResponse(await r.json());
      if (cover) { coverCache.url = cover; break; }
    } catch (e) { /* offline: presence works without cover */ }
  }
  return coverCache.url;
}
let lastMedia = { track: null, pausedSince: 0 };

// Synced lyrics via LRCLIB (free, no key) — opt-in only, cached per track.
let lyricsCache = { key: null, lines: [], fetchedAt: 0 };
async function fetchLyrics(track) {
  const key = `${track.title}|${track.artist}`;
  if (lyricsCache.key === key) return lyricsCache.lines;
  lyricsCache = { key, lines: [], fetchedAt: Date.now() };
  for (const url of nowPlaying.lyricsUrls(track)) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'Wicked-RP (Discord Rich Presence)' }, signal: AbortSignal.timeout(6000) });
      if (!r.ok) continue;
      const lines = nowPlaying.parseLyricsResponse(await r.json());
      if (lines.length) { lyricsCache.lines = lines; break; }
    } catch (e) { /* offline: presence works without lyrics */ }
  }
  return lyricsCache.lines;
}

// Keyless Windows now-playing via SMTC (System Media Transport Controls).
// Reads whatever is playing: Spotify, browsers, YouTube in Chrome, etc. No API keys.
async function getNowPlayingSessions() {
  if (process.platform !== 'win32' || smtcUnavailable) return [];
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
      $out = @()
      foreach ($s in $mgr.GetSessions()) {
        try {
          $props = Await ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
          $info = $s.GetPlaybackInfo()
          $tl = $s.GetTimelineProperties()
          $out += [pscustomobject]@{
            title = [string]$props.Title; artist = [string]$props.Artist; album = [string]$props.Album
            genres = [string](($props.Genres) -join ','); playbackType = [string]$info.PlaybackType
            sourceAppId = [string]$s.SourceAppUserModelId
            playbackStatus = [int]$info.PlaybackStatus
            positionSec = [double]$tl.Position.TotalSeconds
            durationSec = [double]$tl.EndTime.TotalSeconds
          }
        } catch { }
      }
      Write-Output ("OKJSON|" + (ConvertTo-Json -Compress -InputObject @($out)))
    } catch { Write-Output ("ERR|" + $_.Exception.Message) }
  `;
  const encoded = Buffer.from(ps, 'utf16le').toString('base64');
  try {
    const { stdout } = await execAsync(`powershell -NoProfile -EncodedCommand ${encoded}`, { encoding: 'utf8', windowsHide: true, timeout: 8000 });
    const line = (stdout || '').split('\n').find((l) => l.startsWith('OKJSON|') || l.startsWith('ERR|'));
    if (!line) return [];
    if (line.startsWith('ERR|')) { log.warn('SMTC error:', line.slice(4).trim()); return []; }
    const parsed = JSON.parse(line.slice(7) || '[]');
    return (Array.isArray(parsed) ? parsed : [parsed])
      .filter((t) => t && String(t.title || '').trim())
      .map((t) => ({ title: String(t.title).trim(), artist: String(t.artist || '').trim(),
        album: String(t.album || '').trim(), sourceAppId: String(t.sourceAppId || ''),
        app: nowPlaying.friendlyApp(t.sourceAppId),
        genres: String(t.genres || ''), playbackType: String(t.playbackType || ''),
        playbackStatus: Number(t.playbackStatus) || 0,
        positionSec: Math.max(0, Number(t.positionSec) || 0),
        durationSec: Math.max(0, Number(t.durationSec) || 0) }));
  } catch (e) {
    smtcUnavailable = true;
    log.warn('Now-playing detection unavailable:', e.message);
    return [];
  }
}

// Picks the session the user's allow/block list + paused setting allow.
async function getNowPlaying() {
  const sessions = await getNowPlayingSessions();
  return nowPlaying.pickSession(sessions, {
    mode: automations.mediaAppMode, list: automations.mediaAppList,
    showPausedFor: (t) => mediaSettingsFor(t).showPaused,
    filter: (t) => !harvest2.isExcluded(t, automations.mediaExcludeSongs)
      && harvest2.podcastAllowed(t, automations.mediaPodcastMode)
      && mediaSettingsFor(t).podcast !== false,
  });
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
    const friendly = core.friendlyProcess(procName, FRIENDLY_APP_NAMES);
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
  'windowsterminal.exe': 'Windows Terminal', 'cmd.exe': 'Command Prompt', 'idea64.exe':'IntelliJ IDEA','pycharm64.exe':'PyCharm','webstorm64.exe':'WebStorm','rider64.exe':'Rider','obs64.exe':'OBS Studio','afterfx.exe':'After Effects','blender.exe':'Blender','figma.exe':'Figma','vlc.exe':'VLC','mpv.exe':'mpv','plex.exe':'Plex',
};

function buildActiveAppActivity(app) {
  const coding=/code|visual studio|sublime|notepad|terminal|powershell|cmd/i.test(app.name+' '+app.process);
  const tpl = (enhancements.codingPresenceEnabled&&coding)?(enhancements.codingTemplate||'💻 {app} — {title}'):(automations.activeAppTemplate || '📁 {app}');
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
    workMin: core.clamp(Number(config&&config.workMin)||Number(automations.pomodoro&&automations.pomodoro.workMin)||25,1,180),
    breakMin: core.clamp(Number(config&&config.breakMin)||Number(automations.pomodoro&&automations.pomodoro.breakMin)||5,1,60),
    cycles: core.clamp(Math.floor(Number(config&&config.cycles)||Number(automations.pomodoro&&automations.pomodoro.cycles)||4),1,24),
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
  let gpuTemp = null;
  if (automations.statsEnabled) {
    try {
      const { stdout } = await execAsync('nvidia-smi --query-gpu=temperature.gpu --format=csv,noheader,nounits', { encoding: 'utf8', windowsHide: true, timeout: 6000 });
      const g = parseInt(String(stdout).trim(), 10);
      if (!isNaN(g)) gpuTemp = g;
    } catch (e) { /* no NVIDIA GPU / driver — stays null */ }
  }
  return { ram, cpu: isNaN(cpu) ? null : cpu, gpuTemp, uptimeMin: Math.floor(process.uptime() / 60), battery, charging };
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
      .replace(/\{gpu\}/g, ambientState.stats.gpuTemp ?? '—')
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
  return automations.scheduleRules.find((r)=>core.scheduleActive(r)) || null;
}

// Scheduler: rotate through chosen profiles every N minutes
function schedulerTick() {
  const a = automations;
  if (!a.schedulerEnabled || !rpcConnected || automationState.mode !== 'manual') return;
  const profiles = store.get('profiles', []);
  const chosen = profiles.filter((p) => (a.schedulerProfileIds || []).includes(p.id));
  if (chosen.length === 0) return;
  const intervalMs = (a.schedulerIntervalMin || 30) * 60 * 1000;
  if (schedulerState.primed && Date.now() - schedulerState.lastRotate < intervalMs) return; schedulerState.primed=true;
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
      if (automationState.savedManual) setActivity(automationState.savedManual); else clearActivity();
      broadcast('automation-status', { mode: 'manual', isIdle: false });
    }

    if (automationState.isIdle) return; // idle overrides everything

    // ---- GAME AUTO-DETECT ---------------------------------------------
    if (a.gameDetect && a.gameRules.length > 0) {
      const procs = await listRunningProcesses();
      const rule = a.gameRules.find((r) => r.process && procs.includes(r.process.toLowerCase()));
      if (rule && (automationState.mode !== 'game' || automationState.gameMatchId !== rule.id)) {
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
      let track = await getNowPlaying();
      if (track && nowPlaying.playbackState(track) === 'paused') {
        if (!lastMedia.track || nowPlaying.trackKey(lastMedia.track) !== nowPlaying.trackKey(track))
          lastMedia = { track, pausedSince: Date.now() };
        else lastMedia.track = track;
      } else if (track) {
        lastMedia = { track, pausedSince: 0 };
      } else if (a.mediaStickyPaused && harvest2.stickyKeep(lastMedia, Date.now(), a.mediaStickyMinutes)) {
        track = lastMedia.track; // sticky: session gone, song stays pinned
      }
      const ps = track ? mediaSettingsFor(track) : null;
      let lyricsLine = '';
      if (track && ps.lyrics && nowPlaying.playbackState(track) === 'playing') {
        lyricsLine = nowPlaying.lyricAt(await fetchLyrics(track), track.positionSec);
      }
      let artworkUrl = null;
      if (track && (ps.artwork || ps.cover)) {
        const fetched = ps.cover ? await fetchCoverArt(track) : null;
        artworkUrl = harvest2.chooseArtwork(track, {
          animated: ps.artwork, cover: ps.cover,
          overrides: a.mediaArtworkOverrides, fetchedCover: fetched }).url;
      }
      const mediaKey = track ? `${nowPlaying.trackKey(track)}|${lyricsLine}|${artworkUrl || ''}` : null;
      if (track && mediaKey !== automationState.mediaTrackKey) {
        if (automationState.mode === 'manual') automationState.savedManual = currentActivity;
        automationState.mediaTrackKey = mediaKey;
        automationState.mode = 'media';
        setActivity(buildMediaActivity(track, lyricsLine, artworkUrl));
        log.info(`Automation: now playing — ${track.title} by ${track.artist} (${track.app || 'unknown app'})`);
        broadcast('automation-status', { mode: 'media', track, lyricsLine });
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
          automationState.activeAppKey = app.name; automationState.activeAppTitle=app.title;
          automationState.mode = 'activeapp';
          setActivity(buildActiveAppActivity(app));
          broadcast('automation-status', { mode: 'activeapp', app: app.name });
        } else if (automationState.mode === 'activeapp' && automations.activeAppShowTitle && automationState.activeAppTitle !== app.title) { automationState.activeAppTitle=app.title;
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

    // ---- ANIMATED GIF ROTATION (external URLs) -------------------------
    if (enhancements.enabled && enhancements.animatedRotationEnabled && automationState.mode==='manual') {
      const urls=mediaPresence.parsePlaylist(enhancements.animatedUrls||'');
      const interval=Math.max(1,Number(enhancements.animatedRotationMin)||5)*60000;
      if(urls.length && Date.now()-animatedState.last>=interval){const pick=mediaPresence.nextInPlaylist(urls,animatedState.index,enhancements.animatedShuffle===true);animatedState.index=pick.next;animatedState.last=Date.now();
        const base=currentActivity&&currentActivity.details?currentActivity:{details:'Wicked RP',state:'Animated presence ✨',type:0};
        const slot=enhancements.animatedSlot==='small'?'small':enhancements.animatedSlot==='both'?'both':'large';
        const applied=mediaPresence.applyMedia(base,pick.value,slot);
        setActivity(applied.activity);broadcast('automation-status',{mode:'animated',url:pick.value,slot});}
    }
    // ---- AMBIENT (weather / system stats) -----------------------------
    const ambientWanted = (a.weatherEnabled || a.statsEnabled || a.batteryEnabled) && automationState.mode === 'manual';
    if (ambientWanted) {
      const now = Date.now();
      if (a.weatherEnabled && now - ambientState.lastWeatherFetch > 15 * 60 * 1000) {
        ambientState.lastWeatherFetch = now;
        ambientState.weather = await fetchWeather();
      }
      if ((a.statsEnabled||a.batteryEnabled) && now - ambientState.lastStatsFetch > 60 * 1000) {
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
          else connectDiscord(store.get('selectedDiscordType','discord'), store.get('discordAppId', DEFAULT_DISCORD_APP_ID));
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
  setupAutoUpdate();
  createTray();

  const savedAppId = store.get('discordAppId', DEFAULT_DISCORD_APP_ID);
  const savedType = store.get('selectedDiscordType', 'discord');

  // Auto-detect and connect to Discord (never crash the app on RPC errors)
  try {
    const instances = await getDiscordInstances();
    if (instances.length > 0) {
      // PREFER stable Discord over PTB/Canary — user can switch in the UI
      for (const inst of instances) connectDiscord(inst.id, savedAppId);
    } else {
      log.info('No Discord instances detected. Will auto-connect when Discord starts.');
    }
  } catch (err) {
    log.error('Auto-connect failed (app continues running):', err.message);
  }

  // Continuously monitor for Discord — auto-connect as soon as it opens.
  // Eco polling (Solari idea): 3s while things change, 10s when stable.
  let ecoStableTicks = 0, ecoLastKey = '';
  const ecoLoop = async () => {
    if (isQuitting) return;
    try {
      const instances = await getDiscordInstances();
      const runningIds = instances.map((i) => i.id);
      // Tell the renderer which Discords are open
      broadcast('discord-instances', { running: runningIds, connected: getConnectedInstances(),
        sync: accounts.accountSync(instances, getConnectedInstances(), getSelectedIds(), store.get('selectedDiscordType', 'discord'), store.get('applyAllAccounts', false) === true) });

      // If a Discord is open but we're not connected, connect automatically
      // (skip types that recently failed login — 60s backoff, no spam)
      { const now=Date.now();
        for (const t of runningIds) if(!activeDiscordTypes.includes(t)&&!connectingTypes[t]&&(!loginFailures[t]||loginFailures[t]<now)) connectDiscord(t, store.get('discordAppId', DEFAULT_DISCORD_APP_ID)); }
      // Clean up dead connections (Discord closed but event didn't fire)
      for (const type of [...activeDiscordTypes]) {
        if (!runningIds.includes(type)) {
          disconnectDiscord(type);
        }
      }
      // Automations: idle presence, game auto-detect, media now-playing
      await automationTick();
      const ecoKey = runningIds.join(',') + '|' + automationState.mode;
      ecoStableTicks = ecoKey === ecoLastKey ? ecoStableTicks + 1 : 0;
      ecoLastKey = ecoKey;
    } catch (err) {
      // Never crash from monitoring
    }
    if (!isQuitting) setTimeout(ecoLoop, harvest.ecoPollMs(ecoStableTicks));
  };
  ecoLoop();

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

app.on('window-all-closed', () => { if (!store.get('minimizeToTray', true)) app.quit(); });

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
    const hk=enhancements.hotkeys||{};
    if(features.validateHotkey(hk.clear)) globalShortcut.register(hk.clear,()=>{clearActivity();broadcast('presence-cleared');});
    if(features.validateHotkey(hk.toggle)) globalShortcut.register(hk.toggle,()=>{if(mainWindow){mainWindow.isVisible()?mainWindow.hide():mainWindow.show();}});
    globalShortcutsRegistered = true;
    log.info('Global hotkeys registered: Ctrl+Alt+1..5 apply presets');
  } catch (e) { log.warn('Failed to register global shortcuts:', e.message); }
}

// ---------------------------------------------------------------- presets
const DEFAULT_PRESETS = [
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
function loadPresets() {
  try {
    if (fs.existsSync(PRESETS_FILE)) {
      const parsed=JSON.parse(fs.readFileSync(PRESETS_FILE, 'utf8')); if(Array.isArray(parsed)) return parsed.filter(p=>p&&p.name);
    }
  } catch (e) { /* ignore */ }
  return DEFAULT_PRESETS.map(p=>({...p}));
}

function savePresets(presets) {
  try {
    fs.writeFileSync(PRESETS_FILE, JSON.stringify(presets, null, 2));
  } catch (e) { log.error('Failed to save presets:', e.message); }
}

// ---------------------------------------------------------------- IPC handlers

// ---------------------------------------------------------------- auto-update
// Klipz-style: check on open (default ON, toggle in Settings) + every 6h,
// banner + Settings button, download/install CLICK-ONLY. Feed = GitHub
// Releases (Tone730/Wicked-RP) via electron-updater; latest.yml + sha512
// beside the NSIS installer. Unsigned build: verifyUpdateCodeSignature is
// off in package.json — sha512 over HTTPS proves the file matches the
// release, not the publisher. No release yet = honest 'no-release' state.
let updateState = { phase: 'idle', currentVersion: APP_VERSION, version: null, percent: 0, error: null };
let autoUpdater = null;
function publishUpdate() {
  updateState.text = updatesLib.statusText(updateState);
  updateState.notify = updatesLib.shouldNotify(updateState.version, store.get('dismissedUpdateVersion', null));
  broadcast('update-status', { ...updateState });
  return { ...updateState };
}
function setUpdate(patch) { updateState = { ...updateState, ...patch }; return publishUpdate(); }
function setupAutoUpdate() {
  if (!app.isPackaged) { setUpdate({ phase: 'dev' }); return; }
  try { autoUpdater = require('electron-updater').autoUpdater; }
  catch (e) { setUpdate({ phase: 'error', error: 'updater missing from build' }); return; }
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = false;
  autoUpdater.allowPrerelease = false;
  autoUpdater.allowDowngrade = false;
  autoUpdater.logger = log;
  autoUpdater.on('checking-for-update', () => setUpdate({ phase: 'checking', error: null }));
  autoUpdater.on('update-available', (info) => setUpdate({ phase: 'available', version: info.version, percent: 0 }));
  autoUpdater.on('update-not-available', () => setUpdate({ phase: 'up-to-date', version: null }));
  autoUpdater.on('download-progress', (p) => setUpdate({ phase: 'downloading', percent: p.percent || 0 }));
  autoUpdater.on('update-downloaded', (info) => setUpdate({ phase: 'ready', version: info.version, percent: 100 }));
  autoUpdater.on('error', (err) => {
    const kind = updatesLib.classifyUpdateError(err && err.message);
    setUpdate({ phase: kind, error: kind === 'error' ? String(err && err.message || err).slice(0, 200) : null });
  });
  if (store.get('updateCheckOnOpen', true) !== false) {
    setTimeout(() => { checkForUpdates().catch(() => {}); }, 4000);
    setInterval(() => { if (store.get('updateCheckOnOpen', true) !== false) checkForUpdates().catch(() => {}); }, 6 * 60 * 60 * 1000);
  }
}
async function checkForUpdates() {
  if (!app.isPackaged || !autoUpdater) return setUpdate({ phase: app.isPackaged ? 'error' : 'dev', error: app.isPackaged ? 'updater unavailable' : null });
  try { await autoUpdater.checkForUpdates(); } catch (e) { /* error event sets state */ }
  return publishUpdate();
}
async function downloadUpdate() {
  if (!autoUpdater) return publishUpdate();
  // Always jump straight to the latest: re-check before downloading.
  const before = updateState.version;
  await checkForUpdates();
  if (updateState.phase !== 'available') return publishUpdate();
  if (before && updatesLib.isNewer(updateState.version, before)) log.info(`Newer update v${updateState.version} found — fetching latest instead of v${before}`);
  try { await autoUpdater.downloadUpdate(); } catch (e) { /* error event */ }
  return publishUpdate();
}
async function installUpdate() {
  if (!autoUpdater || updateState.phase !== 'ready') return publishUpdate();
  // Re-check before installing; a newer release wins over the downloaded one.
  const downloaded = updateState.version;
  try {
    const r = await autoUpdater.checkForUpdates();
    const latest = r && r.updateInfo && r.updateInfo.version;
    if (latest && updatesLib.isNewer(latest, downloaded)) {
      setUpdate({ phase: 'available', version: latest, percent: 0 });
      return downloadUpdate();
    }
  } catch (e) { log.info('Pre-install re-check failed; installing downloaded update as-is'); }
  isQuitting = true;
  try { clearActivity(); disconnectDiscord(); } catch (e) { /* ignore */ }
  autoUpdater.quitAndInstall(false, true);
  return publishUpdate();
}
ipcMain.handle('update-get', async () => publishUpdate());
ipcMain.handle('update-check', async () => checkForUpdates());
ipcMain.handle('update-download', async () => downloadUpdate());
ipcMain.handle('update-install', async () => installUpdate());
ipcMain.handle('update-dismiss', async () => { if (updateState.version) store.set('dismissedUpdateVersion', updateState.version); return publishUpdate(); });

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
    appVersion: APP_VERSION, updateCheckOnOpen: store.get('updateCheckOnOpen', true) !== false, startMinimised: !!store.get('startMinimised', false), applyAllAccounts: store.get('applyAllAccounts',false)===true, selectedDiscordType: store.get('selectedDiscordType','discord'), selectedDiscordTypes: getSelectedIds(), accountProfiles: store.get('accountProfiles',{}), firstRunCompleted: store.get('firstRunCompleted',false),
  };
});

ipcMain.handle('save-settings', async (event, settings={}) => {
  if (!settings || typeof settings !== 'object') return {success:false,error:'Invalid settings'};
  if (settings.discordAppId !== undefined && core.isAppId(settings.discordAppId)) store.set('discordAppId', String(settings.discordAppId).trim());
  if (settings.profiles !== undefined) store.set('profiles', core.dedupeProfiles(settings.profiles));
  if (settings.activeProfile !== undefined) store.set('activeProfile', settings.activeProfile ? String(settings.activeProfile).slice(0,80) : null);
  if (settings.startOnBoot !== undefined) { store.set('startOnBoot', !!settings.startOnBoot); app.setLoginItemSettings({ openAtLogin: !!settings.startOnBoot }); }
  for (const k of ['minimizeToTray','autoApply','firstRunCompleted','applyAllAccounts','updateCheckOnOpen','startMinimised']) if(settings[k]!==undefined) store.set(k,!!settings[k]);
  if (settings.theme !== undefined) store.set('theme', String(settings.theme).slice(0,40));
  if (settings.language !== undefined && gaps.LANGUAGES.includes(settings.language)) store.set('language', settings.language);
  if (settings.accentColor !== undefined) store.set('accentColor', /^#[0-9a-f]{6}$/i.test(settings.accentColor||'')?settings.accentColor:null);
  return { success: true };
});

ipcMain.handle('set-presence', async (event, activity) => {
  const v=core.validateActivity(activity); if(!v.valid) return {success:false,error:v.message};
  activity=v.activity;
  // Presence is bound to the Application ID used at handshake. If the form
  // carries a different app id, reconnect the selected client with it first
  // or Discord shows the presence under the wrong app (or not at all).
  const selected=store.get('selectedDiscordType','discord');
  const wantAppId=activity.appId||store.get('discordAppId',DEFAULT_DISCORD_APP_ID);
  if(!core.isAppId(wantAppId)) return {success:false,error:'Application ID must be 17-20 digits.'};
  if(rpcClients[selected]?.connected && String(rpcClients[selected].appId)!==String(wantAppId)){
    store.set('discordAppId',String(wantAppId));
    disconnectDiscord(selected);
    delete loginFailures[selected];
    connectDiscord(selected,String(wantAppId));
    for(let i=0;i<50 && !rpcClients[selected]?.connected;i++) await new Promise(r=>setTimeout(r,200));
    if(!rpcClients[selected]?.connected) return {success:false,error:'Reconnecting with that Application ID timed out — check the ID and that Discord is open.'};
  } else if(activity.appId) store.set('discordAppId',String(activity.appId));
  let result;
  try{result=await setActivity(activity,null,{requireConnected:true});}
  catch(e){broadcast('presence-updated',{activity});return{success:false,error:e.message,saved:true};}
  broadcast('presence-updated', { activity });
  const conn=getConnectedInstances().find(c=>result.applied.includes(c.id));
  return { success: true, applied: result.applied, account: conn?conn.label:null };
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

ipcMain.handle('presence-health', async () => presenceHealth({ instances: getConnectedInstances(),
  selectedId: store.get('selectedDiscordType','discord'), selectedIds: getSelectedIds(), activity: currentActivity,
  appId: store.get('discordAppId', DEFAULT_DISCORD_APP_ID), applyAll: store.get('applyAllAccounts', false) === true }));
ipcMain.handle('assign-account-profile', async (event, { discordType, profileId } = {}) => {
  const conn = getConnectedInstances().find(c=>c.id===discordType); if(!conn) return {success:false,error:'That account is not connected.'};
  store.set('accountProfiles', accounts.assignProfile(store.get('accountProfiles',{}), conn, profileId||null));
  return { success:true, account: conn.label };
});
ipcMain.handle('get-connected-instances', async (event) => {
  return getConnectedInstances();
});

ipcMain.handle('switch-discord-account', async (event, discordType) => {
  const running = await getDiscordInstances();
  const merged = running.map((r) => {
    const conn = getConnectedInstances().find((c) => c.id === r.id);
    return { ...r, connected: !!conn?.connected, user: conn?.user || null };
  });
  const result = accounts.switchTarget(merged, discordType);
  if (!result.ok) return result;
  const prevType=store.get('selectedDiscordType','discord');
  saveSelection([...getSelectedIds(), result.selectedId], result.selectedId);
  if (result.needsConnect) { delete loginFailures[result.selectedId]; connectDiscord(result.selectedId, store.get('discordAppId', DEFAULT_DISCORD_APP_ID));
    for(let i=0;i<40 && !rpcClients[result.selectedId]?.connected;i++) await new Promise(r=>setTimeout(r,200)); }
  const conn=getConnectedInstances().find(c=>c.id===result.selectedId);
  if (conn?.connected) { const pid=accounts.profileForAccount(store.get('accountProfiles',{}), conn);
    const prof=pid && store.get('profiles',[]).find(p=>p.id===pid);
    if (prof) setActivity(prof.activity, result.selectedId).catch(()=>{});
    else if (currentActivity) setActivity(currentActivity, result.selectedId).catch(()=>{}); }
  const out={...result,ok:!!conn?.connected,target:conn||result.target,selectedIds:getSelectedIds(),message:conn?.connected?`Switched to ${conn.label}`:`Could not connect ${result.target.name} — is it open and logged in?`,error:conn?.connected?undefined:'Connection timed out',instances:getConnectedInstances(),sync:await getAccountSync()};
  broadcast('rpc-status', { connected: rpcConnected, discordType: result.selectedId, user: conn?.user||null, instances: getConnectedInstances() });
  return out;
});

ipcMain.handle('get-automations', async () => {
  return automations;
});

ipcMain.handle('save-automations', async (event, auto) => {
  if(!auto||typeof auto!=='object') return {success:false}; automations = { ...automations, ...auto, gameRules:Array.isArray(auto.gameRules)?auto.gameRules.slice(0,100):automations.gameRules, scheduleRules:Array.isArray(auto.scheduleRules)?auto.scheduleRules.slice(0,100):automations.scheduleRules, idleThresholdMin:core.clamp(Number(auto.idleThresholdMin)||10,1,240), schedulerIntervalMin:core.clamp(Number(auto.schedulerIntervalMin)||30,1,1440), rotationIntervalMin:core.clamp(Number(auto.rotationIntervalMin)||15,1,1440) };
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
    if (!data || typeof data !== 'object' || !data.settings || typeof data.settings !== 'object') return { success: false, error: 'Invalid backup' };
    const allowed=['discordAppId','profiles','activeProfile','startOnBoot','minimizeToTray','autoApply','theme','language','accentColor','selectedDiscordType','firstRunCompleted','automations','presenceHistory'];
    for (const k of allowed) if (data.settings[k] !== undefined) store.set(k, k==='profiles'?core.dedupeProfiles(data.settings[k]):data.settings[k]);
    if (data.settings.automations && typeof data.settings.automations==='object') automations={...automations,...data.settings.automations};
    if (Array.isArray(data.presets)) savePresets(data.presets.filter(p=>p&&p.name).slice(0,200));
    return { success: true };
  } catch (e) { return { success: false, error: e.message }; }
});

ipcMain.handle('reset-defaults', async () => {
  try {
    store.clear(); automations=store.get('automations',automations); currentActivity=null; currentPresenceEntry=null;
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
  const key = core.mediaKey(filename);
  return { success: true, key, filename };
});

ipcMain.handle('save-selected-discord-type', async (event, discordType) => {
  if (!accounts.isClientId(discordType)) return { success: false, error: 'Unknown Discord client.' };
  saveSelection([...getSelectedIds(), discordType], discordType);
  return { success: true, selectedIds: getSelectedIds() };
});
ipcMain.handle('get-account-sync', async () => getAccountSync());
ipcMain.handle('set-selected-accounts', async (event, opts = {}) => {
  const before = accounts.applyTargets(getConnectedInstances(), getSelectedIds(), store.get('applyAllAccounts', false) === true);
  if (opts.applyAll !== undefined) store.set('applyAllAccounts', !!opts.applyAll);
  const saved = saveSelection(opts.ids, opts.primaryId);
  const after = accounts.applyTargets(getConnectedInstances(), saved.selectedIds, store.get('applyAllAccounts', false) === true);
  // Clear presence from accounts the user just deselected; apply to new ones.
  for (const t of before) if (!after.includes(t) && rpcClients[t]?.connected) rpcClients[t].client.clearActivity().catch(() => {});
  if (currentActivity) for (const t of after) if (!before.includes(t)) setActivity(currentActivity, t).catch(() => {});
  const sync = await getAccountSync(); broadcastSync(sync);
  return { success: true, ...saved, sync };
});
ipcMain.handle('resync-accounts', async () => {
  // Force fresh READY reads so real account names re-sync after switching
  // accounts inside a Discord client.
  const running = await getDiscordInstances();
  for (const inst of running) { disconnectDiscord(inst.id); delete loginFailures[inst.id]; }
  for (const inst of running) connectDiscord(inst.id, store.get('discordAppId', DEFAULT_DISCORD_APP_ID));
  for (let i = 0; i < 60 && running.some(r => !rpcClients[r.id]?.connected); i++) await new Promise(r => setTimeout(r, 200));
  const sync = await getAccountSync(); broadcastSync(sync);
  return { success: true, sync };
});
ipcMain.handle('clear-account-presence', async (event, discordType) => {
  const cd = rpcClients[discordType];
  if (!cd?.connected) return { success: false, error: 'That account is not connected.' };
  await cd.client.clearActivity().catch(() => {});
  return { success: true };
});
ipcMain.handle('apply-account-presence', async (event, { discordType, activity } = {}) => {
  if (!rpcClients[discordType]?.connected) return { success: false, error: 'That account is not connected.' };
  const v = core.validateActivity(activity || currentActivity);
  if (!v.valid) return { success: false, error: v.message };
  const r = await setActivity(v.activity, discordType, { requireConnected: true });
  return { success: true, applied: r.applied };
});

ipcMain.handle('open-url', async (event, url) => {
  if(!core.isHttpUrl(url)) return {success:false,error:'Only http(s) URLs can be opened'}; await shell.openExternal(url);
  return { success: true };
});

ipcMain.handle('upload-media', async (event, files) => {
  const saved=[]; const errors=[];
  for (const f of Array.isArray(files)?files.slice(0,50):[]) {
    const safe=core.safeMediaName(f&&f.name); const data=f&&f.data;
    if(!safe||!data||data.length>25*1024*1024){errors.push(String(f&&f.name||'file'));continue;}
    let dest=path.join(MEDIA_DIR,safe); let n=2;
    while(fs.existsSync(dest)){const ext=path.extname(safe);dest=path.join(MEDIA_DIR,path.basename(safe,ext)+'-'+(n++)+ext);}
    fs.writeFileSync(dest,Buffer.from(data)); saved.push(path.basename(dest));
  }
  broadcast('media-updated',{action:'upload',files:saved});
  return {success:saved.length>0,saved,errors,mediaList:getMediaList()};
});
ipcMain.handle('get-default-presets', async () => DEFAULT_PRESETS.map(p=>({...p})));
ipcMain.handle('get-media-list', async (event) => {
  return getMediaList();
});

ipcMain.handle('delete-media', async (event, filename) => {
  try {
    const filePath = core.safeJoin(MEDIA_DIR, path.basename(String(filename||''))); if(!filePath) return {success:false,error:'Invalid filename'};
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
    const merged = core.dedupeProfiles([...existing, ...data.profiles]);
    store.set('profiles', merged);
    if (data.activeProfile) store.set('activeProfile', data.activeProfile);
    return { success: true, imported: data.profiles.length };
  } catch (e) {
    return { success: false, error: e.message };
  }
});

ipcMain.handle('get-enhancements',async()=>({enhancements,templates:features.TEMPLATES,buttons:features.BUTTON_PRESETS,themes:features.THEME_GALLERY,cssPresets:harvest2.CSS_PRESETS,factoryPresets:harvest2.factoryPresets(DEFAULT_DISCORD_APP_ID,enhancements.savedAppIds||''),soundExts:harvest2.SOUND_EXTS,soundGuide:soundboard.DISCORD_GUIDE,micGuide:soundboard.MIC_PASSTHROUGH_GUIDE,profile:{gradients:profileCustom.GRADIENTS,frames:profileCustom.FRAMES,nameStyles:profileCustom.NAME_STYLES,bios:profileCustom.BIO_TEMPLATES,statusPacks:profileCustom.STATUS_PACKS,vfxModes:vfx.VFX_MODES},more:{quick:more.QUICK_STATUSES,seasonal:more.seasonalPreset()}}));
ipcMain.handle('soundboard-route',async(event,opts={})=>soundboard.routeStatus(opts||{}));
ipcMain.handle('stats-export',async(event,format)=>{const history=store.get('presenceHistory',[]);return{success:true,text:format==='json'?harvest3.statsJson(history):harvest3.statsCsv(history),summary:harvest3.statsSummary(history)};});
ipcMain.handle('profile-pack-export',async()=>({success:true,pack:harvest4.exportProfilePack({profiles:store.get('profiles',[]),activeProfile:store.get('activeProfile',null)})}));
ipcMain.handle('profile-pack-import',async(event,text)=>{const r=harvest4.importProfilePack(text);if(!r.ok)return{success:false,error:r.error};const merged=core.dedupeProfiles([...store.get('profiles',[]),...r.profiles]);store.set('profiles',merged);if(r.activeProfile)store.set('activeProfile',r.activeProfile);return{success:true,imported:r.profiles.length,name:r.name};});
ipcMain.handle('profile-pack',async(event,opts={})=>({success:true,pack:{...profileCustom.profilePack(opts||{}),vfx:vfx.vfxVars((opts&&opts.vfxMode)||'glow',(opts&&opts.vfxIntensity)||1)},bio:opts&&opts.bioId?profileCustom.bioText(opts.bioId,opts.vars||{}):undefined,styledName:profileCustom.styleText((opts&&opts.name)||'',(opts&&opts.nameStyle)||'plain')}));
ipcMain.handle('lint-presence',async(event,activity)=>more.lintPresence(activity||{}));
ipcMain.handle('more-tool',async(event,{action,opts={}}={})=>{
 if(action==='music'){let o={...(opts||{})};
  // Keyless YouTube oEmbed fills real title/channel/thumbnail.
  const oe=music.oembedUrl(o.url);
  if(oe&&!o.title){try{const r=await fetch(oe,{signal:AbortSignal.timeout(6000)});
   if(r.ok){const meta=music.parseOEmbed(await r.json());
    if(meta)o={...o,title:meta.title,artist:o.artist||meta.artist,coverUrl:meta.coverUrl};}}catch(e){/* offline/private: build from link alone */}}
  const r=music.parseMusicLink(o.url,o);
  return r?{success:true,activity:r.activity,shareText:r.shareText,service:r.service}
          :{success:false,error:'Paste a YouTube, YouTube Music, Spotify, or SoundCloud link.'};}
 if(action==='lastfmLive'){const url=gaps.lastfmRecentUrl(opts.username,opts.apiKey);
  if(!url)return{success:false,error:'Enter your Last.fm username + your own free API key (last.fm/api).'};
  try{const r=await fetch(url,{signal:AbortSignal.timeout(8000)});
   if(!r.ok)return{success:false,error:'Last.fm said HTTP '+r.status+' — check username/key.'};
   const parsed=gaps.parseLastfmRecent(await r.json(),opts.username);
   return parsed?{success:true,activity:parsed.activity}
    :{success:false,error:'No recent track on that Last.fm account.'};}
  catch(e){return{success:false,error:'Could not reach Last.fm: '+e.message};}}
 if(action==='mediaLive'){const kind=String(opts.kind||'plex').toLowerCase();
  const url=gaps.mediaServerUrl(kind,opts.base);
  if(!url)return{success:false,error:'Enter your server address like http://192.168.1.5:32400 (Plex) or :8096 (Jellyfin).'};
  const headers={'Accept':'application/json'};
  if(kind==='plex'&&opts.token)headers['X-Plex-Token']=String(opts.token).slice(0,256);
  if(kind==='jellyfin'&&opts.token)headers['X-Emby-Token']=String(opts.token).slice(0,256);
  if(kind==='trakt'){if(!opts.token)return{success:false,error:'Trakt needs your own client ID.'};
   headers['trakt-api-version']='2';headers['trakt-api-key']=String(opts.token).slice(0,256);
   if(opts.accessToken)headers['Authorization']='Bearer '+String(opts.accessToken).slice(0,512);}
  try{const r=await fetch(url,{headers,signal:AbortSignal.timeout(8000)});
   if(r.status===204)return{success:false,error:'Nothing playing right now.'};
   if(!r.ok)return{success:false,error:kind+' said HTTP '+r.status+' — check address/token.'};
   const json=await r.json().catch(()=>null);
   const activity=kind==='plex'?gaps.parsePlexSessions(json)
    :kind==='jellyfin'?gaps.parseJellyfinSessions(json):gaps.parseTraktWatching(json);
   return activity?{success:true,activity}:{success:false,error:'Nothing playing right now.'};}
  catch(e){return{success:false,error:'Could not reach your '+kind+' server: '+e.message};}}
 if(action==='browserSnippet')return{success:true,text:gaps.browserSyncSnippet(MEDIA_PORT,
  enhancements.apiTokenEnabled?enhancements.apiToken:'')};
 if(action==='winget')return{success:true,text:gaps.wingetManifest(APP_VERSION)};
 const tools={browser:o=>harvest.browserMediaPresence(o),hardware:o=>harvest.hardwarePresence(o.stats||o,o.template),countdown:more.countdownPresence,goal:more.goalPresence,promo:o=>more.promoKit(o).activity,shop:more.shopDropPresence,stream:o=>more.streamKit(o).activity,coding:o=>harvest3.codingPresence(o),watch:o=>harvest3.watchPresence(o),lastfm:o=>harvest3.lastfmPresence(o),activity:o=>harvest3.activityPresence(o),live:o=>harvest4.livePresence(o),focus:o=>harvest4.focusPresence(o),calendar:o=>harvest4.calendarPresence(o),game:o=>harvest4.gameSessionPresence(o),weather:o=>harvest4.weatherPresence(o),browserImport:o=>harvest4.browserMediaImport(o.payload??o),reading:o=>harvest5.readingPresence(o),workout:o=>harvest5.workoutPresence(o),lfg:o=>harvest5.lfgPresence(o),commissions:o=>harvest5.commissionsPresence(o),tournament:o=>harvest5.tournamentPresence(o),mood:o=>harvest5.moodPresence(o),travel:o=>harvest5.travelPresence(o),clock:o=>harvest5.clockPresence(o),creative:o=>harvest5.creativePresence(o),linkbio:o=>harvest5.linkBioPresence(o),obs:o=>gaps.obsLivePresence(o),ics:o=>gaps.icsPresence(o.text||o.payload||'')};
 const fn=tools[action];if(!fn)return{success:false,error:'Unknown tool'};const activity=fn(opts||{});
 return activity?{success:true,activity}:{success:false,error:'Could not build that presence — check the link.'};});
ipcMain.handle('save-enhancements',async(event,data={})=>{if(!data||typeof data!=='object')return{success:false};
 const css=features.sanitizeCss(data.customCss??enhancements.customCss); if(!css.ok)return{success:false,error:css.error};
 enhancements={...enhancements,...data,customCss:css.css,animatedRotationMin:core.clamp(Number(data.animatedRotationMin)||5,1,1440),hotkeys:{...enhancements.hotkeys,...(data.hotkeys||{})}};
 saveEnhancements(); fireWebhook('enhancements.saved',{animatedRotationEnabled:enhancements.animatedRotationEnabled}); return{success:true,enhancements};});
ipcMain.handle('browse-assets',async(event,appId)=>{
 const id=String(appId||store.get('discordAppId',DEFAULT_DISCORD_APP_ID)).trim();
 const url=nowPlaying.assetsUrl(id);
 if(!url)return{success:false,error:'Application ID must be 17–20 digits.'};
 try{const r=await fetch(url,{signal:AbortSignal.timeout(8000)});
  const assets=r.ok?nowPlaying.parseAssets(await r.json().catch(()=>null),id):[];
  const verdict=nowPlaying.appIdVerdict(id,r.status,assets);
  return{success:verdict.ok,appId:id,assets,message:verdict.message,error:verdict.ok?undefined:verdict.message};}
 catch(e){return{success:false,appId:id,assets:[],error:'Could not reach Discord: '+e.message};}});
ipcMain.handle('inspect-media',async(event,filename)=>{const fp=core.safeJoin(MEDIA_DIR,path.basename(String(filename||'')));if(!fp||!fs.existsSync(fp))return{success:false,error:'File not found'};
 const buf=fs.readFileSync(fp);const gif=features.parseGif(buf);return{success:true,name:path.basename(fp),size:buf.length,gif,advice:features.assetAdvice({key:core.mediaKey(filename)})};});
ipcMain.handle('convert-clip',async(event,opts={})=>{const fp=core.safeJoin(MEDIA_DIR,path.basename(String(opts.filename||'')));if(!fp||!fs.existsSync(fp))return{success:false,error:'Clip not found in Media Manager'};
 const outName=core.mediaKey(opts.filename)+'-animated.gif';const out=path.join(MEDIA_DIR,outName);
 const args=opts.optimizeOnly?features.gifOptimizeArgs(fp,out,opts):features.clipToGifArgs(fp,out,opts);
 return new Promise(resolve=>execFile('ffmpeg',args,{windowsHide:true,timeout:120000},(err)=>{if(err)resolve({success:false,error:'ffmpeg not available or conversion failed. Install ffmpeg (winget install Gyan.FFmpeg), restart Wicked RP, retry. '+err.message});
  else{const gif=features.parseGif(fs.readFileSync(out));broadcast('media-updated',{action:'convert',file:outName});resolve({success:true,file:outName,gif,mediaList:getMediaList()});}}));});
ipcMain.handle('list-plugins',async()=>{const dir=path.join(app.getPath('userData'),'plugins');try{fs.mkdirSync(dir,{recursive:true});
 const plugins=[];for(const f of fs.readdirSync(dir).filter(x=>x.endsWith('.json')).slice(0,100)){try{const v=features.validatePlugin(JSON.parse(fs.readFileSync(path.join(dir,f),'utf8')));plugins.push(v.ok?v.plugin:{id:f,name:f,error:v.error,templates:[]});}catch(e){plugins.push({id:f,name:f,error:e.message,templates:[]});}}
 return{success:true,dir,plugins};}catch(e){return{success:false,error:e.message,plugins:[]};}});
ipcMain.handle('test-webhook',async()=>fireWebhook('test',{message:'Hello from John\'s Wicked RP'}));
ipcMain.on('minimize-to-tray', () => {
  if (mainWindow) mainWindow.hide();
});

ipcMain.on('navigate-to', (event, view) => {
  if (mainWindow) mainWindow.webContents.send('navigate-to', view);
});
