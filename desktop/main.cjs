// CoFound desktop app (Electron). Starts the CoFound server inside the app on a private local port,
// then shows the UI in a native window. Data lives in the user's app-data folder; the Gemini key is
// encrypted with the operating system's protected storage (safeStorage) — Phase 1 NFR-09.
const { app, BrowserWindow, Menu, shell, dialog, ipcMain, safeStorage, session, Notification } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const net = require('node:net');
const crypto = require('node:crypto');
const { pathToFileURL } = require('node:url');

app.setAppUserModelId('pk.edu.nu.cofound');
if (!app.requestSingleInstanceLock()) app.quit();

const DATA = app.getPath('userData');
const KEY_FILE = path.join(DATA, 'gemini.key');
const SECRET_FILE = path.join(DATA, 'session.secret');
let win = null;
let baseUrl = '';

/* ------------------------------ secrets ------------------------------ */
function readKey() {
  try {
    const buf = fs.readFileSync(KEY_FILE);
    return safeStorage.isEncryptionAvailable() ? safeStorage.decryptString(buf) : buf.toString('utf8');
  } catch {
    return process.env.GEMINI_API_KEY || '';
  }
}
function saveKey(key) {
  fs.mkdirSync(DATA, { recursive: true });
  if (!key) return fs.rmSync(KEY_FILE, { force: true });
  fs.writeFileSync(KEY_FILE, safeStorage.isEncryptionAvailable() ? safeStorage.encryptString(key) : Buffer.from(key, 'utf8'));
}
function sessionSecret() {
  try {
    return fs.readFileSync(SECRET_FILE, 'utf8');
  } catch {
    const s = crypto.randomBytes(48).toString('hex');
    fs.mkdirSync(DATA, { recursive: true });
    fs.writeFileSync(SECRET_FILE, s, { mode: 0o600 });
    return s;
  }
}

const freePort = () =>
  new Promise((resolve, reject) => {
    const s = net.createServer();
    s.unref();
    s.on('error', reject);
    s.listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => resolve(port));
    });
  });

async function waitForServer(url, ms = 20000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try {
      const r = await fetch(url + '/api/health');
      if (r.ok) return true;
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  return false;
}

/* ------------------------------ server ------------------------------ */
async function startServer() {
  const port = await freePort();
  const appDir = path.join(__dirname, 'app');
  Object.assign(process.env, {
    PORT: String(port),
    HOST: '127.0.0.1',
    NODE_ENV: 'production',
    DB_PATH: path.join(DATA, 'cofound.db'),
    CLIENT_DIST: path.join(appDir, 'client'),
    JWT_SECRET: sessionSecret(),
    GEMINI_API_KEY: readKey(),
    SEED_DEMO: 'true',
    MOCK_STEP_MS: process.env.MOCK_STEP_MS || '1600',
  });
  await import(pathToFileURL(path.join(appDir, 'server.mjs')).href);
  baseUrl = `http://127.0.0.1:${port}`;
  return waitForServer(baseUrl);
}

/* ------------------------------ key dialog ------------------------------ */
function keyDialog() {
  const d = new BrowserWindow({
    parent: win ?? undefined,
    modal: !!win,
    width: 560,
    height: 430,
    resizable: false,
    minimizable: false,
    title: 'Gemini API key',
    backgroundColor: '#FFFFFF',
    autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload-key.cjs'), contextIsolation: true, sandbox: true },
  });
  d.loadFile(path.join(__dirname, 'key.html'));
}

ipcMain.handle('key:open', () => keyDialog());
ipcMain.handle('key:status', () => ({ hasKey: !!readKey(), encrypted: safeStorage.isEncryptionAvailable() }));
ipcMain.handle('key:save', (_e, key) => {
  const k = String(key || '').trim();
  if (k && !/^[A-Za-z0-9_.\-]{20,}$/.test(k)) return { ok: false, message: 'That does not look like a Gemini API key. Copy it again from aistudio.google.com/apikey.' };
  saveKey(k);
  setTimeout(() => {
    app.relaunch();
    app.exit(0);
  }, 400);
  return { ok: true };
});

/* ------------------------------ window ------------------------------ */
function createWindow() {
  win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    title: 'CoFound',
    backgroundColor: '#F6F7FB',
    show: false,
    icon: path.join(__dirname, 'assets', 'icon.png'),
    webPreferences: { preload: path.join(__dirname, 'preload-main.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  win.once('ready-to-show', () => win.show());
  win.loadURL(baseUrl + '/');

  // Source links open in the user's browser; generated PDFs (blob:) open in a CoFound window.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith('blob:')) return { action: 'allow', overrideBrowserWindowOptions: { width: 1000, height: 900, autoHideMenuBar: true } };
    if (/^https?:\/\//.test(url) && !url.startsWith(baseUrl)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', (e, url) => {
    if (!url.startsWith(baseUrl)) {
      e.preventDefault();
      if (/^https?:\/\//.test(url)) shell.openExternal(url);
    }
  });
  win.on('closed', () => (win = null));
}

function menu() {
  const tpl = [
    {
      label: 'File',
      submenu: [
        { label: 'My Plans', accelerator: 'CmdOrCtrl+H', click: () => win?.loadURL(baseUrl + '/plans') },
        { label: 'New Plan', accelerator: 'CmdOrCtrl+N', click: () => win?.loadURL(baseUrl + '/plans/new') },
        { type: 'separator' },
        { label: 'Open Downloads folder', click: () => shell.openPath(app.getPath('downloads')) },
        { type: 'separator' },
        { role: 'quit' },
      ],
    },
    {
      label: 'AI',
      submenu: [
        { label: 'Set Gemini API key…', click: keyDialog },
        { label: 'Use demo mode (remove key)', click: () => { saveKey(''); app.relaunch(); app.exit(0); } },
      ],
    },
    { label: 'View', submenu: [{ role: 'reload' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { type: 'separator' }, { role: 'togglefullscreen' }, ...(app.isPackaged ? [] : [{ role: 'toggleDevTools' }])] },
    {
      label: 'Help',
      submenu: [
        { label: 'Help and guide', click: () => win?.loadURL(baseUrl + '/settings?tab=help') },
        { label: 'Replay onboarding', click: () => win?.loadURL(baseUrl + '/welcome') },
        { label: 'Open data folder', click: () => shell.openPath(DATA) },
        { type: 'separator' },
        {
          label: 'About CoFound',
          click: () =>
            dialog.showMessageBox(win, {
              type: 'info',
              title: 'About CoFound',
              message: 'CoFound — AI teammates for startup planning',
              detail: `Version ${app.getVersion()}\nCS3014 Applied HCI, FAST-NUCES, Fall 2026\nAI: ${readKey() ? 'Google Gemini API' : 'demo mode (no key set)'}\nData folder: ${DATA}`,
            }),
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(tpl));
}

app.on('second-instance', () => {
  if (win) {
    if (win.isMinimized()) win.restore();
    win.focus();
  }
});

app.whenReady().then(async () => {
  // Files go straight to Downloads (the Download and Success screen says so) with a native notification.
  session.defaultSession.on('will-download', (_e, item) => {
    const target = path.join(app.getPath('downloads'), item.getFilename());
    item.setSavePath(target);
    item.once('done', (_ev, state) => {
      if (state === 'completed' && Notification.isSupported()) {
        const n = new Notification({ title: 'CoFound', body: `Saved to Downloads: ${item.getFilename()}` });
        n.on('click', () => shell.showItemInFolder(target));
        n.show();
      }
    });
  });
  session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => cb(permission === 'notifications'));

  menu();
  let ok = false;
  try {
    ok = await startServer();
  } catch (e) {
    console.error(e);
  }
  if (!ok) {
    dialog.showErrorBox('CoFound could not start', `The built-in server did not start. Your saved plans are safe in:\n${DATA}\n\nClose CoFound and open it again.`);
    app.quit();
    return;
  }
  createWindow();
});

app.on('window-all-closed', () => app.quit());
