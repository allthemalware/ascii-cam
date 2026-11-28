# ASCII Cam

Live ASCII art from your webcam, a video file or a screen share. Runs in the
browser, nothing gets uploaded anywhere.

Live version: https://allthemalware.github.io/ascii-cam/

It's the browser version of [ascii_tube](https://github.com/allthemalware/ascii_tube).

## Features

- olive green theme by default, all four colours can be changed
- palettes based on old screens: Game Boy, amber and green phosphor, Apple II,
  CGA, C64, Hercules, VT220, plasma, IBM 5151, Matrix, paper white
- character ramps: short and long ASCII, shade blocks, 1/8 blocks, braille,
  half-width katakana, hex, digits, binary, stipple, or type your own
- mono, phosphor (gradient by brightness) or full colour from the source
- CRT effects: scanlines, glow, curvature, flicker, chromatic aberration,
  vignette, noise, phosphor trails and an LCD grid, plus a few presets that set
  everything at once
- save a PNG, copy the frame as text, or record up to 30s (mp4 if the browser
  can, webm otherwise)
- settings are kept in localStorage

Curvature, aberration and flicker only apply to the preview. The other effects
are drawn into the canvas, so they show up in snapshots and recordings.

## Running it locally

The camera needs https or localhost, and ES modules won't load from file://, so
serve the folder with anything:

    python3 -m http.server 8000

then open http://localhost:8000.

## Desktop app (use it as your camera in Discord)

`desktop/` wraps the same page in Electron and writes the output to a
v4l2loopback device, so it shows up as a normal webcam called "ASCII Cam" in
Discord, OBS, browsers and so on. Linux only.

### Install (Arch)

    cd packaging/arch
    makepkg -si

This pulls in electron43, ffmpeg and v4l2loopback-dkms. dkms needs the headers
for your kernel (`linux-headers`, `linux-zen-headers`, ...). After that, start
ASCII Cam from your app launcher or run `ascii-cam`.

Or run it straight from the repo:

    sudo pacman -S --needed electron43 ffmpeg v4l2loopback-dkms
    electron43 desktop

### Using it with Discord

1. Open ASCII Cam. It starts your webcam and the virtual camera output on its
   own.
2. After a reboot the loopback device doesn't exist yet. Click "Create device"
   and enter your password (it runs `modprobe v4l2loopback` through pkexec).
3. In Discord go to Settings > Voice & Video and pick "ASCII Cam" as the
   camera.

Leave ASCII Cam running during the call (minimised is fine). Discord only
sees the camera while the app is sending frames. Curvature, aberration and
flicker aren't part of the output, same as recordings.

To have the device created at boot instead of clicking the button each time:

    echo v4l2loopback | sudo tee /etc/modules-load.d/v4l2loopback.conf
    echo 'options v4l2loopback devices=1 video_nr=10 card_label="ASCII Cam" exclusive_caps=1' \
      | sudo tee /etc/modprobe.d/v4l2loopback.conf

### If Discord doesn't list it

- Check that the Virtual camera section says "sending to /dev/videoN", then
  reopen Discord's Voice & Video settings.
- Flatpak Discord needs device access:
  `flatpak override --user --device=all com.discordapp.Discord`
- With more than one loopback device you can pick one with
  `ASCII_CAM_DEVICE=/dev/video10 ascii-cam`.
