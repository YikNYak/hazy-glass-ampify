// Theme script for the custom Ampify build. The playback position and beat grid are both in milliseconds.
let catalogId = "";
let beats = [];
let bars = [];
let requestId = 0;
const catalogOutputDelayMs = 105;  // On this output, Apple Music's playhead leads the Windows audio stream.
const gridCache = new Map();
let timingTrimMs = 0;
let syncSource = 0;
let activeInterval = 25;
let idle = false;

function lastMarkerAt(markers, position) {
    let low = 0;
    let high = markers.length;
    while (low < high) {
        const mid = Math.floor((low + high) / 2);
        if (markers[mid] <= position) low = mid + 1;
        else high = mid;
    }
    return low - 1;
}

function gesture(kind, beat) {
    const swing = Math.sin(beat * Math.PI / 2);
    const arc = Math.cos(beat * Math.PI / 2);
    switch (kind) {
        // From a wide lateral arc to a vertical rise and a diagonal figure eight.
        case 0: return [swing, 0.35 * arc, 0.6 * swing];
        case 1: return [0.32 * Math.sin(beat * Math.PI / 3), arc, -0.72 * swing];
        default: return [0.76 * swing, 0.67 * Math.sin(beat * Math.PI), 0.72 * arc];
    }
}

function validInterval(ms) {
    return ms >= 220 && ms <= 1500;
}

function beatAccent(delta, release) {
    if (!Number.isFinite(delta) || delta < -36 || delta >= release) return 0;
    return (1 + Math.cos(Math.PI * delta / (delta < 0 ? 36 : release))) / 2;
}

function coverMotionAt(position) {
    const index = lastMarkerAt(beats, position);
    if (index < 0) return null;
    const currentGap = beats[index + 1] - beats[index];
    const previousGap = beats[index] - beats[index - 1];
    const interval = Number.isFinite(currentGap) ? currentGap : previousGap;
    if (!validInterval(interval)) return null;
    const elapsed = position - beats[index];
    if (elapsed > interval) return null;
    const phase = Math.min(1, elapsed / interval);
    const beat = index + phase;
    const previousInterval = validInterval(previousGap) ? previousGap : interval;
    const easedPhase = phase * phase * (3 - 2 * phase);
    const localInterval = previousInterval + (interval - previousInterval) * easedPhase;
    const tempo = Math.max(0, Math.min(1, (850 - localInterval) / 500));
    const release = Math.max(95, Math.min(interval * 0.43, 245));
    const hit = Math.max(beatAccent(elapsed, release), beatAccent(elapsed - interval, release));
    const barIndex = lastMarkerAt(bars, position);
    const barLength = bars[barIndex + 1] - bars[barIndex] || bars[barIndex] - bars[barIndex - 1];
    const barPhase = barIndex >= 0 && barLength > 0 ? Math.min(1, (position - bars[barIndex]) / barLength) : 0;
    const phrase = barIndex >= 0 ? barIndex / 2 + barPhase / 2 : beat / 8;
    const shape = Math.floor(phrase);
    const blend = (1 - Math.cos(Math.PI * (phrase - shape))) / 2;
    const from = gesture(shape % 3, beat);
    const to = gesture((shape + 1) % 3, beat);
    const [sway, lift, tilt] = from.map((axis, i) => axis + (to[i] - axis) * blend);
    const barHit = Math.max(beatAccent(position - bars[barIndex], release),
                            beatAccent(position - bars[barIndex + 1], release));
    const travel = 0.35 + tempo * 0.24 + hit * 0.19 + barHit * 0.16;
    return [
        hit * (0.30 + tempo * 0.27) + barHit * 0.22,
        sway * travel,
        lift * travel,
        tilt * travel,
        60000 / interval
    ];
}

function markers(timestamps) {
    return Array.isArray(timestamps)
        ? [...new Set(timestamps.filter(time => Number.isFinite(time) && time >= 0))].sort((a, b) => a - b)
        : [];
}

async function loadBeats(id) {
    const currentRequest = ++requestId;
    beats = [];
    bars = [];
    if (!id) return;
    if (gridCache.has(id)) {
        ({ beats, bars } = gridCache.get(id));
        return;
    }
    try {
        const results = await Ampify.music.analysis([id]);
        if (currentRequest !== requestId) return;
        const grid = results[id]?.beats;
        beats = markers(grid?.beatsInMilliseconds);
        bars = markers(grid?.barsInMilliseconds);
        if (beats.length) {
            if (gridCache.size >= 8) gridCache.delete(gridCache.keys().next().value);
            gridCache.set(id, { beats, bars });
        }
    } catch {
        // The renderer follows live audio until a usable grid is available.
    }
}

function tick() {
    let clock;
    if (typeof Ampify.music.coverBeatClock === "function") {
        clock = Ampify.music.coverBeatClock() || ["", 0, false];
    } else {
        const state = Ampify.player.state();
        clock = [state.track?.catalogId || "", state.positionMs, state.playing];
    }
    const [id, position, moving] = clock;
    if (id !== catalogId && syncSource !== 1) {
        catalogId = id;
        void loadBeats(id);
    }
    if (!moving) {
        if (!idle) Ampify.music.coverBeatLevel(0);
        idle = true;
        return 175;
    }
    idle = false;
    const pose = syncSource !== 1 && Number.isFinite(position)
        ? coverMotionAt(position - catalogOutputDelayMs - timingTrimMs) : null;
    Ampify.music.coverBeatLevel(...(pose || [null]));
    return activeInterval;
}

Ampify.ready.then(() => {
    if (typeof Ampify.music?.coverBeatLevel !== "function") return;
    const get = (key, fallback) => Ampify.config?.get(key, fallback) ?? fallback;
    let timer;
    let previousSettings = "";

    function update() {
        timer = setTimeout(update, tick());
    }

    function applySettings() {
        const moving = get("moving-artwork", true);
        const strength = get("motion-strength", 100) / 100;
        const smooth = get("vocal-smoothing", 85) / 100;
        const trim = Math.min(get("timing-trim", 0), 20);
        const source = Math.max(0, ["Automatic", "Live audio", "Catalog when available"].indexOf(get("sync-source", "Automatic")));
        const balanced = get("motion-quality", "Smooth") === "Balanced";
        const beatPulses = get("beat-pulses", true);
        const extra = get("extra-artwork-effects", false);
        const instruments = get("instrument-motion", true);
        const diagnostics = get("runtime-logging", false);
        const coverSettings = [moving ? strength : 0, smooth, trim, source, beatPulses, instruments || extra, balanced];
        if (extra) coverSettings.push(0b1111111);
        const signature = JSON.stringify([moving, diagnostics, coverSettings]);
        if (signature === previousSettings) return;
        previousSettings = signature;

        timingTrimMs = trim;
        activeInterval = balanced ? 33 : 25;
        if (syncSource !== source) {
            ++requestId;
            catalogId = "";
            beats = [];
            bars = [];
        }
        syncSource = source;
        Ampify.music.coverMotionSettings?.(...coverSettings);

        const usesGrid = moving && strength > 0 && source !== 1;
        if (!usesGrid) {
            clearTimeout(timer);
            timer = undefined;
            idle = false;
            Ampify.music.coverBeatLevel(null);
        } else if (timer === undefined) {
            timer = setTimeout(update, 0);
        }
        if (diagnostics) Ampify.log("Beat Sync settings applied " + JSON.stringify(coverSettings));
    }

    applySettings();
    // The host keeps an in-memory snapshot of settings. Keep this off the render clock.
    const settingsTimer = setInterval(applySettings, 500);
    Ampify.onStop(() => {
        ++requestId;
        clearInterval(settingsTimer);
        clearTimeout(timer);
        Ampify.music.coverBeatLevel(0);
        Ampify.music.coverMotionSettings?.(null);
    });
});
