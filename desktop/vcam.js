// v4l2loopback output. Frames come in as raw RGBA and get piped through ffmpeg,
// which converts them and writes them to the loopback device.

const fs = require('fs');
const path = require('path');
const { spawn, execFile } = require('child_process');

const LABEL = 'ASCII Cam';
const VIDEO_NR = 10;
const SYSFS = '/sys/class/video4linux';

// Loopback devices have no parent device, so they show up under
// /sys/devices/virtual. Real webcams sit under usb/pci.
function listDevices() {
  let names = [];
  try { names = fs.readdirSync(SYSFS); } catch { return []; }
  const out = [];
  for (const n of names) {
    if (!/^video\d+$/.test(n)) continue;
    let real = '';
    try { real = fs.realpathSync(path.join(SYSFS, n)); } catch { continue; }
    if (!real.startsWith('/sys/devices/virtual/')) continue;
    let name = '';
    try { name = fs.readFileSync(path.join(SYSFS, n, 'name'), 'utf8').trim(); } catch { /* ignore */ }
    out.push({ path: '/dev/' + n, name });
  }
  // ours first, then by number
  const num = (d) => Number(d.path.replace(/\D/g, ''));
  out.sort((a, b) => (b.name === LABEL) - (a.name === LABEL) || num(a) - num(b));
  return out;
}

function which(cmd) {
  for (const dir of (process.env.PATH || '/usr/bin').split(':')) {
    const p = path.join(dir, cmd);
    try { fs.accessSync(p, fs.constants.X_OK); return p; } catch { /* keep looking */ }
  }
  return null;
}

function lastLine(s) {
  const lines = s.trim().split('\n').filter(Boolean);
  return lines.length ? lines[lines.length - 1] : '';
}

class VirtualCam {
  constructor(onState) {
    this.onState = onState;
    this.proc = null;
    this.device = null;
    this.frameBytes = 0;
    this.dropped = 0;
  }

  info() {
    return {
      label: LABEL,
      devices: listDevices(),
      moduleLoaded: fs.existsSync('/sys/module/v4l2loopback'),
      ffmpeg: !!which('ffmpeg'),
      running: !!this.proc,
      device: this.device,
    };
  }

  start({ width, height, fps }) {
    this.stop();
    width = Math.round(width); height = Math.round(height); fps = Math.round(fps);
    if (!(width >= 160 && width <= 3840 && height >= 90 && height <= 2160) || width % 2 || height % 2) {
      return { ok: false, error: `bad size ${width}x${height}` };
    }
    fps = Math.min(60, Math.max(5, fps || 30));

    const ffmpeg = which('ffmpeg');
    if (!ffmpeg) return { ok: false, error: 'ffmpeg not found' };
    const dev = process.env.ASCII_CAM_DEVICE || (listDevices()[0] || {}).path;
    if (!dev) return { ok: false, error: 'no v4l2loopback device' };

    const args = [
      '-hide_banner', '-loglevel', 'error',
      '-f', 'rawvideo', '-pix_fmt', 'rgba', '-video_size', `${width}x${height}`,
      '-framerate', String(fps), '-i', 'pipe:0',
      '-f', 'v4l2', '-pix_fmt', 'yuv420p', dev,
    ];
    const proc = spawn(ffmpeg, args, { stdio: ['pipe', 'ignore', 'pipe'] });
    let stderr = '';
    proc.stderr.on('data', (d) => { stderr = (stderr + d).slice(-4000); });
    proc.stdin.on('error', () => { /* EPIPE if ffmpeg died, handled in exit */ });
    proc.on('error', (err) => {
      if (this.proc !== proc) return;
      this.proc = null;
      this.onState({ running: false, device: null, error: err.message });
    });
    proc.on('exit', (code) => {
      if (this.proc !== proc) return; // stopped on purpose
      this.proc = null;
      this.onState({ running: false, device: null, error: lastLine(stderr) || `ffmpeg exited (${code})` });
    });

    this.proc = proc;
    this.device = dev;
    this.frameBytes = width * height * 4;
    this.dropped = 0;
    this.onState({ running: true, device: dev, error: null });
    return { ok: true, device: dev };
  }

  // Returns false when the frame was dropped (ffmpeg not keeping up, or not running).
  write(data) {
    const p = this.proc;
    if (!p || !p.stdin.writable || !data || data.byteLength !== this.frameBytes) return false;
    if (p.stdin.writableNeedDrain) { this.dropped++; return false; }
    p.stdin.write(Buffer.from(data.buffer, data.byteOffset, data.byteLength));
    return true;
  }

  stop() {
    const p = this.proc;
    if (!p) return;
    this.proc = null;
    this.device = null;
    p.stdin.destroy();
    p.kill('SIGTERM');
    this.onState({ running: false, device: null, error: null });
  }

  // Load the module via polkit. Not persistent, see the README for that.
  setup() {
    const modprobe = which('modprobe') || '/usr/bin/modprobe';
    const args = [modprobe, 'v4l2loopback', 'devices=1', `video_nr=${VIDEO_NR}`,
      `card_label=${LABEL}`, 'exclusive_caps=1'];
    return new Promise((resolve) => {
      execFile('pkexec', args, (err, _out, errOut) => {
        if (!err) return resolve({ ok: true });
        let msg = (errOut || '').trim() || err.message;
        if (err.code === 126 || err.code === 127) msg = 'cancelled';
        if (/not found/i.test(msg) && /v4l2loopback/.test(msg)) {
          msg = 'v4l2loopback is not installed (pacman -S v4l2loopback-dkms)';
        }
        resolve({ ok: false, error: msg });
      });
    });
  }
}

module.exports = { VirtualCam, listDevices, LABEL };
