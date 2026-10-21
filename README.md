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
