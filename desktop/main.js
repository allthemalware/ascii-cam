// Desktop wrapper: loads the web app from the repo root and adds a v4l2loopback
// virtual camera so other apps (Discord etc.) can use the output as a webcam.

const path = require('path');
const { pathToFileURL } = require('url');
const {
  app, BrowserWindow, Menu, ipcMain, protocol, net, session, desktopCapturer,
} = require('electron');
const { VirtualCam } = require('./vcam');

const SCHEME = 'ascii-cam';
const ORIGIN = `${SCHEME}://app`;
const WEB_ROOT = path.resolve(__dirname, '..');
const SERVED = ['index.html', 'css', 'js'];

// Keep rendering while the window is minimised or behind Discord.
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');

protocol.registerSchemesAsPrivileged([
  { scheme: SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  let win = null;
  const vcam = new VirtualCam((state) => {
    if (win && !win.isDestroyed()) win.webContents.send('vcam:state', state);
  });

  app.on('second-instance', () => {
    if (!win) return;
    if (win.isMinimized()) win.restore();
    win.focus();
  });

  // (URL.origin is 'null' for custom schemes, so compare the parts)
  const isAppUrl = (url) => {
    try {
      const u = new URL(url);
      return u.protocol === SCHEME + ':' && u.host === 'app';
    } catch { return false; }
  };
  const fromApp = (e) => isAppUrl(e.senderFrame && e.senderFrame.url);

  function serve(req) {
    const { host, pathname } = new URL(req.url);
    const rel = path.normalize(decodeURIComponent(pathname)).replace(/^[/\\]+/, '') || 'index.html';
    const top = rel.split(/[/\\]/)[0];
    if (host !== 'app' || rel.startsWith('..') || !SERVED.includes(top)) {
      return new Response('not found', { status: 404 });
    }
    return net.fetch(pathToFileURL(path.join(WEB_ROOT, rel)).toString());
  }

  function setupSession() {
    const ses = session.defaultSession;
    const allowed = new Set(['media', 'clipboard-sanitized-write', 'display-capture']);
    ses.setPermissionRequestHandler((_wc, perm, cb, details) => {
      cb(allowed.has(perm) && isAppUrl(details.requestingUrl));
    });
    ses.setPermissionCheckHandler((_wc, perm, origin) => allowed.has(perm) && isAppUrl(origin));

    // Screen share: take the first screen. On Wayland the portal shows its own picker.
    ses.setDisplayMediaRequestHandler((_req, cb) => {
      desktopCapturer.getSources({ types: ['screen'] })
        .then((sources) => cb(sources.length ? { video: sources[0] } : {}))
        .catch(() => cb({}));
    });
  }

  function createWindow() {
    win = new BrowserWindow({
      width: 1280,
      height: 820,
      minWidth: 720,
      minHeight: 480,
      backgroundColor: '#07080a',
      webPreferences: {
        preload: path.join(__dirname, 'preload.js'),
        backgroundThrottling: false,
      },
    });
    win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
    win.webContents.on('will-navigate', (e, url) => {
      if (!url.startsWith(ORIGIN + '/')) e.preventDefault();
    });
    win.on('closed', () => { win = null; });
    win.loadURL(`${ORIGIN}/index.html`);
  }

  ipcMain.handle('vcam:info', (e) => (fromApp(e) ? vcam.info() : null));
  ipcMain.handle('vcam:start', (e, opts) => (fromApp(e) ? vcam.start(opts || {}) : null));
  ipcMain.handle('vcam:stop', (e) => { if (fromApp(e)) vcam.stop(); });
  ipcMain.handle('vcam:setup', (e) => (fromApp(e) ? vcam.setup() : null));
  ipcMain.on('vcam:frame', (e, data) => {
    if (fromApp(e)) vcam.write(data);
    e.sender.send('vcam:ack');
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(null);
    protocol.handle(SCHEME, serve);
    setupSession();
    createWindow();
  });

  app.on('window-all-closed', () => app.quit());
  app.on('will-quit', () => vcam.stop());
}
