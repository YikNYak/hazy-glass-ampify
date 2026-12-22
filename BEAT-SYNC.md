# Beat Sync internals and upstream integration

Hazy Glass 1.6.2 targets Ampify 1.8.7 on Windows. The theme contains the stylesheet, palette, manifest, and Beat Sync script. The renderer changes are provided as source in [the Ampify patch](ampify-1.8.7-beat-sync.patch). See [the setup instructions](README.md#build-the-windows-prototype).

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

## Verification

1. Play **Take Me Out** by Franz Ferdinand at about **1:06** with the [showcase settings](README.md#settings-and-native-support). Compare the movement during the groove, then pause, seek and resume.
2. Turn off **Moving album artwork**. The cover should stay visible. Test **Background blur** and **Panel blur** independently before resetting them to zero.
3. Change motion strength, beat source, or animation frame rate during playback. The new value should take effect without restarting the app.
4. Run the theme checks with `node --test tests/beat-sync.test.cjs`. For the patched engine, build `ampify_tests` using the same build script and run the executable in the release output.

The port was verified in live playback with pulse, translation, and rotation recorded. Six theme checks passed. The final renderer suite reported 1,795 passes and two skips. Exact audiovisual latency on other devices and frame-by-frame parity across engines were not measured.
