# Hazy Glass for Ampify

Hazy Glass is a glass and album-artwork theme for Apple Music on Windows. This repository contains the full Ampify theme, including the stylesheet, palette, settings manifest, and optional Beat Sync script.

## Beat Sync showcase

These silent previews replay motion measured during live playback with the custom Ampify 1.8.6 renderer. The illustration replaces the album cover and the line shows the measured pulse strength. No account information or song audio is included.

| Japan — Fontaines D.C. (0:10–0:16) | Take Me Out — Franz Ferdinand (1:06–1:15) |
| --- | --- |
| ![Measured Beat Sync motion during Japan](showcase/japan.gif) | ![Measured Beat Sync motion during the main groove of Take Me Out](showcase/take-me-out.gif) |

## Download and try it

Download the ZIP from [Releases](https://github.com/YikNYak/hazy-glass-ampify/releases) and install it as a local theme in Ampify, or copy the contents of [the theme folder](hazy-glass-native/) into an Ampify theme folder named `hazy-glass-native`. Select **Hazy Glass (Beat Sync)** in Ampify.

## What Beat Sync requires

| Ampify setup | What this ZIP does |
| --- | --- |
| Stock Ampify 1.8.6 | Loads the glass layout, floating playback bar, and standard album-art background. |
| Ampify 1.8.6 with the prototype renderer | Adds beat pulses, audio-reactive artwork movement, and the optional extra effects. |
| Ampify with native `on-beat` support | The native wallpaper integration still needs to be adapted and tested. This ZIP uses the prototype integration. |

The ZIP contains the whole theme. It does not contain a renderer DLL. The stylesheet falls back to regular artwork when Ampify does not recognize `content: beat-artwork`. With the prototype renderer, that property creates the reactive artwork layer. The renderer uses live audio for motion, while the theme script can provide a catalog beat grid when available. The script checks for the prototype API before calling it.

### Reproduce the Windows prototype

1. Install **Ampify 1.8.6** and the theme ZIP. For the renderer build, you'll need Git, PowerShell 7, CMake, and Visual Studio 2022 or its Build Tools with **Desktop development with C++** and a Windows SDK. See the [Ampify build instructions for this revision](https://github.com/Shirowwww/ampify/blob/c2cbb8a5ee6ce67e57049e1cf6b923b8fa405262/docs/development/building.md).
2. Check out Ampify commit `c2cbb8a5ee6ce67e57049e1cf6b923b8fa405262`. Download the [prototype patch](https://gist.github.com/YikNYak/f01b1082e8081ef4f8ea1045edb04fc0) into the checkout, then check and apply it before building.

   ```powershell
   git apply --check --ignore-space-change ampify-1.8.6-beat-sync-review.patch
   git apply --ignore-space-change ampify-1.8.6-beat-sync-review.patch
   pwsh -File scripts/build-msvc.ps1 -Target ampify_kernel
   ```

3. Back up the installed `ampify_kernel.dll`. Fully quit Apple Music and make sure its library agent has exited. Replace the **1.8.6** installation's DLL with the one in `build-msvc/release/`, then launch Apple Music with Ampify. Keep the backup so you can restore the stock renderer. Ampify updates can replace this DLL, and the prototype patch is tied to the source revision above.
4. Select **Hazy Glass (Beat Sync)** and enable **Moving album artwork** and **Beat pulses**. Play an audible track with a clear beat. The cover should pulse during playback and settle when you pause. If it stays still, check the Ampify log for `Decor: Grid::before = beat-artwork`. An “ignored” message for `beat-artwork` indicates the stock renderer is still loaded.

### Settings and native support

To reproduce the **Take Me Out** showcase setup, use these values in the theme settings after installing the matching 1.8.6 renderer. They're listed explicitly because the packaged defaults are different. Start playback near **1:06** on the original Franz Ferdinand album version to compare the same section.

| Theme setting | Showcase value |
| --- | --- |
| Moving album artwork | On |
| Beat pulses | On |
| Motion strength | 123% |
| Vocal and piano smoothing | 100% |
| Instrument and vocal-like motion | Off |
| Extra artwork effects | Off |
| Beat source | Automatic |
| Timing trim | 0 ms |
| Animation frame rate | Smooth |

Use the theme's **Green** scheme for the same starting palette. In Ampify's appearance settings, set **Accent colour** to **Artwork** (or run `ampify config theme.accent artwork`). This is an Ampify preference and isn't applied by the ZIP. It lets controls that use the accent, such as the progress and volume sliders, follow the current cover. The main Play/Pause button stays white.

The GIFs illustrate the recorded motion on sample artwork. The real theme moves the album cover behind the glass panels.

The prototype settings include motion strength, beat pulses, smoothing for sustained sounds, live or catalog timing, timing trim, smooth or balanced rendering, and a group of optional effects. The extra effects are off by default.

Ampify's native `animation: … on-beat` is tracked in [Ampify issue #39](https://github.com/Shirowwww/ampify/issues/39). The maintainer's example targets the fullscreen cover. For Hazy Glass, the integration point to confirm is the artwork layer behind the main window. Native support for a basic pulse would remove the custom renderer dependency for that effect. The prototype's extra motion effects are separate.

The current theme and custom renderer were tested on Windows with Ampify 1.8.6. The renderer produced beat pulses during live playback and its native suite reported 1,784 passes and two skips.

## Credits

- Ampify adaptation and Beat Sync prototype by [YikNYak](https://github.com/YikNYak), Discord `@okaydrku`.
- Visual design heavily inspired by [Hazy by Astromations](https://github.com/Astromations/Hazy).
- The floating playback bar is inspired by [Cinema by Shirowwww](https://github.com/Shirowwww/ampify).

Shirowwww is welcome to adapt, improve, and publish this Ampify theme in the Marketplace with these credits.
