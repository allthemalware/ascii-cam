# ASCII Cam

Live ASCII art from your webcam, a video file or a screen share. Works in the
browser, or as a desktop app you can use as your camera in Discord.

## Getting started

### Just try it

Open https://allthemalware.github.io/ascii-cam/, click **Start camera** and
allow camera access.

### Use it as your Discord camera (Arch Linux)

1. Open a terminal and run:

       sudo pacman -S --needed git base-devel linux-headers
       git clone https://github.com/allthemalware/ascii-cam
       cd ascii-cam/packaging/arch
       makepkg -si

   On the zen or lts kernel, use `linux-zen-headers` or `linux-lts-headers`
   instead of `linux-headers`.
2. Open **ASCII Cam** from your app menu.
3. Click **Create device** and enter your password. You need to do this once
   after every reboot.
4. In Discord go to **Settings > Voice & Video** and pick **ASCII Cam** as the
   camera.

Keep ASCII Cam open while you're in the call. Minimised is fine.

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
- settings are kept in localStorage, nothing gets uploaded

Curvature, aberration and flicker only apply to the preview. The other effects
are drawn into the canvas, so they show up in snapshots, recordings and the
virtual camera.

It's the browser version of [ascii_tube](https://github.com/allthemalware/ascii_tube).

## Running the web version locally

The camera needs https or localhost, and ES modules won't load from file://, so
serve the folder with anything:

    python3 -m http.server 8000

then open http://localhost:8000.

## Desktop app details

`desktop/` wraps the same page in Electron and pipes the output through ffmpeg
into a v4l2loopback device, so it shows up as a normal webcam called "ASCII
Cam" in Discord, OBS, browsers and so on. Linux only. The package pulls in
electron43, ffmpeg and v4l2loopback-dkms.

Run it from the repo without installing:

    sudo pacman -S --needed electron43 ffmpeg v4l2loopback-dkms
    electron43 desktop

Create the device at boot instead of clicking **Create device** each time:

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
