# Hazy Glass for Ampify

Hazy Glass is a glass and album-artwork theme for Apple Music on Windows. This repository contains the full Ampify theme, including the stylesheet, palette, settings manifest, and optional Beat Sync script.

## Download and try it

Download the ZIP from [Releases](https://github.com/YikNYak/hazy-glass-ampify/releases) and install it as a local theme in Ampify, or copy the contents of [the theme folder](hazy-glass-native/) into an Ampify theme folder named `hazy-glass-native`. Select **Hazy Glass (Beat Sync)** in Ampify.

## Playback and settings

The glass layout and artwork fallback use Ampify's theme renderer. This release's full Beat Sync motion uses the [custom renderer prototype for Ampify 1.8.6](https://gist.github.com/YikNYak/f01b1082e8081ef4f8ea1045edb04fc0). The native `on-beat` support discussed in [Ampify issue #39](https://github.com/Shirowwww/ampify/issues/39) is a separate implementation. This ZIP is the existing theme for review. It has not yet been tested with Ampify's upcoming native implementation.

Settings include artwork motion strength, beat pulses, smoothing for sustained sounds, live or catalogue timing, timing trim, smooth or balanced rendering, and an optional group of additional artwork effects.

The current theme and custom renderer were tested on Windows with Ampify 1.8.6. The renderer produced beat pulses during live playback and its native suite reported 1,784 passes and two skips.

## Credits

- Ampify adaptation and Beat Sync prototype by [YikNYak](https://github.com/YikNYak), Discord `@okaydrku`.
- Visual design heavily inspired by [Hazy by Astromations](https://github.com/Astromations/Hazy).
- The floating playback bar is inspired by [Cinema by Shirowwww](https://github.com/Shirowwww/ampify).

Shirowwww is welcome to adapt, improve, and publish this Ampify theme in the Marketplace with these credits.
