# Hazy Glass for Ampify

A glass theme heavily inspired by Astromations' Hazy, with a floating playback bar inspired by Shirowww's Cinema. This repository contains the full theme and the Ampify 1.8.7 renderer patch for the original Beat Sync.

## Beat Sync showcase

These silent previews replay motion measured during live playback with the custom Ampify 1.8.6 renderer. The illustration replaces the album cover and the line shows the measured pulse strength. No account information or song audio is included.

| Japan — Fontaines D.C. (0:10–0:16) | Take Me Out — Franz Ferdinand (1:06–1:15) |
| --- | --- |
| ![Measured Beat Sync motion during Japan](showcase/japan.gif) | ![Measured Beat Sync motion during the main groove of Take Me Out](showcase/take-me-out.gif) |

## Download and try it

Download the ZIP from [Releases](https://github.com/YikNYak/hazy-glass-ampify/releases) and install it as a local theme in Ampify, or copy the contents of [the theme folder](hazy-glass-native/) into an Ampify theme folder named `hazy-glass-native`. Select **Hazy Glass** in Ampify.

## What Beat Sync requires

| Ampify setup | What this ZIP does |
| --- | --- |
| Stock Ampify 1.8.7 | Loads the glass layout, floating playback bar, and standard album-art background. |
| Ampify 1.8.7 with the matching prototype renderer | Adds the original beat-reactive motion and optional artwork blur. |

The theme uses the prototype's live audio detector and can supply catalog beat markers when available. Stock Ampify can display the theme, but its native beat animation uses a different detector and motion path.

### Build the Windows prototype

1. Install Ampify 1.8.7 and select the theme. Use Git, PowerShell 7, CMake, Visual Studio 2022 Build Tools with Desktop development with C++, and a Windows SDK.
2. Check out Ampify commit `c60cdc08ef287d1d2d3edbbc47c7e132aca85826`. Put the [matching renderer patch](ampify-1.8.7-beat-sync.patch) in that checkout, then run:

   ```powershell
   git apply --check --ignore-space-change ampify-1.8.7-beat-sync.patch
   git apply --ignore-space-change ampify-1.8.7-beat-sync.patch
   pwsh -File scripts/build-msvc.ps1 -Target ampify_kernel
   ```

3. Back up the installed `ampify_kernel.dll` and fully quit Apple Music and its library agent. Replace the Ampify 1.8.7 DLL with the one in `build-msvc/release/`, then launch Apple Music with Ampify. Ampify updates can replace the prototype DLL.
4. Select **Hazy Glass** and enable **Moving album artwork** and **Beat pulses**. In **Settings > Ampify > Look**, the **Appearance** group offers background blur, panel blur, artwork visibility, panel corners, playback bar corners, and panel spacing. Background blur softens the cover by up to 35 px. Turning off Moving album artwork keeps the cover visible and stops its beat-driven motion. Panel blur frosts the sidebar, page, lyrics, settings cards, and playback bar independently. Both default to zero to keep the pre-update appearance. Background blur requires the matching prototype renderer. Panel blur uses the built-in Ampify glass effect.

### Settings and native support

To reproduce the **Take Me Out** showcase setup, use these values in the theme settings after installing the matching 1.8.7 renderer. They're listed explicitly because the packaged defaults are different. Start playback near **1:06** on the original Franz Ferdinand album version to compare the same section.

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

See [Renderer patch walkthrough and upstream integration](BEAT-SYNC.md#renderer-patch-walkthrough) for the timing path, performance choices, and verification checklist. The showcase GIFs were recorded with the 1.8.6 prototype. The 1.8.7 port was separately checked in live playback.

## Credits

- Ampify adaptation and Beat Sync prototype by [YikNYak](https://github.com/YikNYak), Discord `@okaydrku`.
- Visual design heavily inspired by [Hazy by Astromations](https://github.com/Astromations/Hazy).
- The floating playback bar is inspired by [Cinema by Shirowwww](https://github.com/Shirowwww/ampify).

The renderer patch modifies Ampify and carries the [upstream license and required notice](LICENSE-ampify.txt).
