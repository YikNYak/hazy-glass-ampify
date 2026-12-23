# Beat Sync internals and upstream integration

## Native port on Ampify 1.8.8

Hazy Glass 1.7.2 uses Ampify's stock artwork, beat, and audio-analysis APIs. The theme package can be installed directly on Ampify 1.8.8. The stock renderer handles playback of artwork poses and the cover-only blur. The artwork layers preserve the complete cover in a centered square sized to the window diagonal. The window clips the transformed layer at draw time, leaving artwork beyond the visible edges for Beat Sync to reveal as it moves.

- The original catalog motion function generates the pulse, lateral sway, vertical lift, and tilt. The script reads separate native song and sound beat timings, uses the track position to schedule the original poses, and falls back to the live reading when the catalog grid is missing or persistently disagrees. It accounts for playback rate and refreshes the timeline on native playback state changes.
- Exact beat poses are included between regular keyframes. On the development machine, a short pose-handoff correction improved alignment with the original renderer. The adjustment is bounded and changes gradually when consistent live hits support a correction.
- With motion off, the cover switches to a static artwork layer. Cover blur and panel blur remain independent. The native artwork API exposes a single transform, so the optional shear, parallax, shimmer, and ripple differ from the prototype. Motion settings read by the script may require reloading the theme if the stock host has not refreshed its settings snapshot.
- The stock renderer was verified against the official 1.8.8 release. The original pose function matched the port at every sampled catalog position in the regression test. Comparing native pose orders against the old capture on the original album version of **Take Me Out** identified a timing lead. In replay, the revised scheduling brought the best-fit offset down to about 5 ms in playback-position space for that passage. This was a pose comparison. It did not measure end-to-end audio-to-screen latency.

Run `node --test tests/beat-sync.test.cjs` in a Git checkout containing the release tags. The parity check loads the 1.6.2 reference directly from its tag. The tests also cover exact beat anchors, pause, seek, live-only mode, silence, and bounded timing adjustment.

## Legacy renderer for Ampify 1.8.7

Hazy Glass 1.6.2 targets Ampify 1.8.7 on Windows. The theme contains the stylesheet, palette, manifest, and Beat Sync script. The renderer changes are provided as source in [the Ampify patch](ampify-1.8.7-beat-sync.patch). See [the legacy setup instructions](https://github.com/YikNYak/hazy-glass-ampify/tree/v1.6.2#build-the-windows-prototype).

## Timing and motion

- The live path combines low-frequency and wider-band onset evidence, tracks tempo and phase, and relates analysis timestamps to the audio output clock. A strong transient can still drive the cover when the phase tracker has weak evidence.
- The theme caches beat and bar timestamps for recent catalog tracks. It derives the pose from the current playhead, using tempo and phrase position to vary pulse, translation and rotation. Seeking recomputes the pose from the new position. Pausing stops feeding the moving pose.
- Automatic mode blends toward live motion when the grid is missing or persistently disagrees with a confident live estimate. Live audio and Catalog when available are also selectable. A 105 ms catalog offset was measured on the development output. Signed timing trim is available because devices and playback paths differ.
- Optional movement uses spectral envelopes for recoil, drift, parallax, shimmer, section dynamics, ripple-like motion and strum shear. Sustained sounds can use slower smoothing. The design reacts to the audio mix and does not isolate instrument stems.

## Rendering and settings

The engine transforms a dedicated artwork layer behind the main window. Smooth mode targets up to 65 updates per second, paced by the display. Balanced mode uses fewer updates. Settings use an in-memory snapshot and are checked independently of the animation timer. Motion settings reach the renderer only when values change.

Turning off **Moving album artwork** leaves the cover visible and still. **Background blur** filters the cover from 0 to 35 px. **Panel blur** uses liquid glass on the sidebar, page, lyrics, settings surfaces, and playback bar. Both default to zero. Artwork visibility, panel spacing and corner radii are separate controls.

## Native integration

Ampify 1.8.7 already supports a native pulse with a configurable release and alternate sway. This prototype keeps that engine alongside the original motion path. The visible difference comes from how the prototype combines phase, tempo, catalog timing and phrase position to compose each pose.

A native port could expose timestamped live beat phase and confidence, allow a theme to drive one transform for the background artwork, and support cover-only blur and live settings changes. The patch is a reference for these behaviors. Its shared audio layout and timing probe are prototype implementation details. The [upstream issue](https://github.com/Shirowwww/ampify/issues/39) hosts the integration discussion.

## Renderer patch walkthrough

### What breaks on the stock engine

The stylesheet first declares a regular artwork layer and then requests the prototype's `beat-artwork` layer. Stock Ampify keeps the regular artwork because it does not recognize the prototype content type. The theme script also checks whether the custom motion API exists before invoking it. Users therefore still get the cover, layout, and panel glass. The missing pieces are the specific pose-driven animation and the filter for that background layer. Adding the stock `on-beat` animation to a normal cover can give it a pulse, but it does not consume the prototype's continuously evaluated pose.

### From audio samples to the artwork

| Stage | Where to look in the patch | Why this change exists |
| --- | --- | --- |
| Live beat estimation | `src/core/audio/analysis.*`, `audio_engine.*`, `sample_path.*` | Carry low-band and wider-band onset evidence into the tempo estimator. Publish tempo, estimated phase, and confidence so a transient can be distinguished from a sustained rhythmic pattern. Ampify's native bass-hit path remains in the port. |
| Time and audio transport | `src/win/audio/audio_hooks.cpp`, `src/core/audio/audio_share.*`, `src/win/audio/audio_sharing.cpp` | Pass the estimated output time of the analysis frame to the process drawing the window so it can account for the age of the frame. The prototype changes the shared-memory layout and increments its version to 11. Both processes must load the same patched build. The cover reader can skip copying frequency data it does not use. |
| Playback clock and script bridge | `src/win/player/player_bridge.cpp`, `src/core/natives/music.cpp`, `src/core/prelude/music.cpp`, and the [theme script](hazy-glass-native/main.js) | The theme reads a compact clock with catalog ID, position in milliseconds, and a moving flag. It looks up the current beat and bar, adjusts for output offset, and sends a pulse value, horizontal and vertical motion, rotation, and BPM. The renderer validates those values. Clearing the pose with `null` gives control back to live analysis. |
| Combining timing sources | `src/core/theme/cover_beat.hpp`, `src/win/theme/audio_bars.*` | A catalog pose expires after 150 ms if the script stops publishing it. In Automatic mode, the renderer compares catalog and live tempo when evidence is available and blends toward the live path after sustained disagreement. A missing catalog grid can use a live phase estimate or a bass attack. Catalog mode prefers its grid when available. Live mode ignores the grid. |
| Motion and optional effects | `src/core/theme/cover_audio_motion.hpp`, `src/win/theme/audio_bars.*` | Use the pose for one cover transform. The optional effects use smoothed spectral envelopes for recoil, drift, parallax, shimmer, section changes, ripple-like motion, and strum shear. Keeping these effects optional preserves the original single-layer look at the tested defaults. |
| Artwork layer and blur | `src/core/theme/properties*.cpp`, `replay.cpp`, `tree.hpp`, `src/win/xaml/xaml_decor.cpp` | Recognize and create the decorative artwork layer behind the interface. Apply the filter inside its own wrapper so the controls stay sharp and the layer keeps its opacity. Extend the filter parser to accept 35 px. A blur of zero leaves the original sharp image. Turning off motion sets motion strength to zero while the artwork layer remains mounted. Panel blur is a separate stock backdrop effect. |
| Live settings | `src/kernel/kernel.cpp` and the [theme script](hazy-glass-native/main.js) | The theme stylesheet and motion script read settings through different paths. Refresh the engine's cached settings when the kit watcher sees changes. The script checks that cache every 500 ms and only sends changed values to the renderer, independently of the beat and render clocks. |
| Diagnostics and tests | `src/win/cover_timing_probe.hpp`, `tests/audio/audio_tests.cpp`, `tests/extensions/api_module_tests.cpp`, `tests/theme/theme_tests.cpp` | The optional timing probe exposes visual poses for local measurement. Engine tests cover beat estimation and the filter limit. The [theme tests](tests/beat-sync.test.cjs) cover seek and pause behavior, change of tempo, timing trim, extra effects, and live setting changes. |

### Build and rollback details

Apply the patch to the exact Ampify commit in the [legacy build guide](https://github.com/YikNYak/hazy-glass-ampify/tree/v1.6.2#build-the-windows-prototype). The patch is a source diff, and the release ZIP contains the theme only. Keep a backup of the stock DLL and close Apple Music and its library agent before swapping the renderer. After starting Ampify, the log should report `Decor: Grid::before = beat-artwork`. If the log says it is ignored, the stock renderer is still in use. Restore the backed-up DLL to return to stock behavior. An Ampify update can replace the patched DLL. Port the source changes to the new version before building against it.

For upstream integration, the first piece to review is the contract between the live clock, catalog pose, and artwork layer. A supported native implementation can expose equivalent timing and motion capabilities without adopting the prototype's shared-memory format, local timing probe, or script polling implementation.

## Verification

1. Play **Take Me Out** by Franz Ferdinand at about **1:06** with the [showcase settings](README.md#settings-and-native-support). Compare the movement during the groove, then pause, seek and resume.
2. Turn off **Moving album artwork**. The cover should stay visible. Test **Background blur** and **Panel blur** independently before resetting them to zero.
3. Change motion strength, beat source, or animation frame rate during playback. The new value should take effect without restarting the app.
4. Run the theme checks with `node --test tests/beat-sync.test.cjs`. For the patched engine, build `ampify_tests` using the same build script and run the executable in the release output.

The port was verified in live playback with pulse, translation, and rotation recorded. Six theme checks passed. The final renderer suite reported 1,795 passes and two skips. Exact audiovisual latency on other devices and frame-by-frame parity across engines were not measured.
