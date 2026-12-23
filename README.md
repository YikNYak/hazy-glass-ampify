# Hazy Glass for Ampify

A glass theme heavily inspired by Astromations' Hazy, with a floating playback bar inspired by Shirowww's Cinema.

**Hazy Glass 1.7.1 runs on stock Ampify 1.8.8.** The theme package includes its Beat Sync script. Install the [latest release ZIP](https://github.com/YikNYak/hazy-glass-ampify/releases/latest) as a local theme, or copy the files in [hazy-glass-native](hazy-glass-native/) into an Ampify theme folder with that name. Select **Hazy Glass** in Ampify. The native version uses the official Ampify renderer.

## Beat Sync

The original catalog pulse, sway, lift, and tilt curves now drive Ampify's native artwork timeline. Automatic mode combines catalog timing with a live bass-based reading when needed. The theme requests new timing on track changes, seeks, pauses and resumes. Change **Beat source** to choose Automatic, Live audio, or Catalog when available.

In **Settings > Ampify > Look**, **Moving album artwork** controls animation while leaving the cover visible. **Background blur** softens the cover up to 35 px. **Panel blur** independently frosts the sidebar, page, settings cards and player. The theme also includes artwork visibility, spacing, corner radius, motion strength, smoothing and timing trim.

The original experimental shear, parallax, shimmer, and ripple effects are represented by simpler single-layer movements in the native port. See [native implementation and verification](BEAT-SYNC.md#native-port-on-ampify-188) for the timing comparison and platform limits.

## Beat Sync showcase

These previews were recorded with the original prototype. They visualize the measured motion with sample artwork and contain no song audio. Use them as a movement reference when trying the native theme.

| Japan — Fontaines D.C. (0:10–0:16) | Take Me Out — Franz Ferdinand (1:06–1:15) |
| --- | --- |
| ![Beat Sync reference on Japan](showcase/japan.gif) | ![Beat Sync reference on Take Me Out](showcase/take-me-out.gif) |

### Settings and native support

For the **Take Me Out** reference, use the original album recording near **1:06** and these settings.

| Setting | Value |
| --- | --- |
| Moving album artwork and Beat pulses | On |
| Motion strength | 123% |
| Vocal and piano smoothing | 100% |
| Instrument motion and Extra artwork effects | Off |
| Beat source | Automatic |
| Timing trim | 0 ms |
| Motion detail | Smooth |

Select the theme's **Green** scheme and set Ampify's **Accent colour** to **Artwork** to let supported controls follow the cover palette. Blur is a personal preference and defaults to zero.

## Legacy renderer

The [1.6.2 release and build guide](https://github.com/YikNYak/hazy-glass-ampify/tree/v1.6.2#build-the-windows-prototype) describe the patched Ampify 1.8.7 prototype. The [patch walkthrough](BEAT-SYNC.md#renderer-patch-walkthrough) remains available for reference. The patch carries the [upstream license and notice](LICENSE-ampify.txt).

## Credits

- Ampify adaptation and Beat Sync by [YikNYak](https://github.com/YikNYak).
- Visual design heavily inspired by [Hazy by Astromations](https://github.com/Astromations/Hazy).
- The floating playback bar is inspired by [Cinema by Shirowwww](https://github.com/Shirowwww/ampify).
