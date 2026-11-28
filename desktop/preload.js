const { contextBridge, ipcRenderer } = require('electron');

// Frames are read straight off the page's canvas here instead of being passed
// in, which saves copying ~3.7MB per frame through the context bridge. Up to
// two frames can be in flight; anything beyond that is skipped.
let ctx = null;
let inFlight = 0;
ipcRenderer.on('vcam:ack', () => { inFlight = Math.max(0, inFlight - 1); });

function pushFrame(width, height) {
  if (inFlight >= 2) return false;
  const src = document.getElementById('output');
  if (!src || src.width !== width || src.height !== height) return false;
  if (!ctx || ctx.canvas.width !== width || ctx.canvas.height !== height) {
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    ctx = c.getContext('2d', { willReadFrequently: true });
  }
  ctx.drawImage(src, 0, 0);
  inFlight++;
  ipcRenderer.send('vcam:frame', ctx.getImageData(0, 0, width, height).data);
  return true;
}

contextBridge.exposeInMainWorld('asciiCamDesktop', {
  info: () => ipcRenderer.invoke('vcam:info'),
  start: (opts) => ipcRenderer.invoke('vcam:start', opts),
  stop: () => ipcRenderer.invoke('vcam:stop'),
  setup: () => ipcRenderer.invoke('vcam:setup'),
  pushFrame,
  onState: (cb) => { ipcRenderer.on('vcam:state', (_e, state) => cb(state)); },
});
