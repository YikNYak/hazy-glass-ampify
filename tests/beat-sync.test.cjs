const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const test = require("node:test");
const path = require("node:path");
const theme = name => path.join(__dirname, "..", "hazy-glass-native", name);

test("catalog grid caps added delay at 20 ms and follows playback, seeks, and pauses", async () => {
    const pulses = [];
    let tick;
    let stop;
    const playback = { playing: true, positionMs: 1105, track: { catalogId: "123" } };
    vm.runInNewContext(fs.readFileSync(theme("main.js"), "utf8"), {
        setInterval() { return 2; }, clearInterval() {},
        setTimeout(callback) { tick = callback; return 1; },
        clearTimeout() {},
        Ampify: {
            ready: { then: callback => callback() },
            config: { get: key => key === "timing-trim" ? 80 : undefined },
            log() {},
            music: {
                async analysis() { return { 123: { beats: { beatsInMilliseconds: [500, 1000, 1500] } } }; },
                coverBeatLevel(...pose) { pulses.push(pose); }
            },
            player: { state: () => playback },
            onStop(callback) { stop = callback; }
        }
    });
    tick();
    await new Promise(setImmediate);
    tick();
    const beforeTrimmedPeak = pulses.at(-1)[0];
    playback.positionMs += 20;
    tick();
    const beatPeak = pulses.at(-1)[0];
    assert.ok(beatPeak > 0.3);
    assert.ok(beatPeak > beforeTrimmedPeak);
    assert.notEqual(pulses.at(-1)[1], 0);
    playback.positionMs = 1185;
    tick();
    assert.ok(pulses.at(-1)[0] > 0 && pulses.at(-1)[0] < beatPeak);
    assert.ok(pulses.at(-1).slice(1, 4).every(axis => Math.abs(axis) <= 1));
    playback.positionMs = 805;
    tick();
    const afterSeek = pulses.at(-1);
    assert.notEqual(afterSeek[2], 0);
    playback.positionMs = 1625;
    tick();
    assert.equal(pulses.at(-1)[0], beatPeak);
    assert.notEqual(pulses.at(-1)[1], afterSeek[1]);
    playback.playing = false;
    tick();
    assert.deepEqual(pulses.at(-1), [0]);
    const writes = pulses.length;
    tick();
    assert.equal(pulses.length, writes);
    stop();
    assert.deepEqual(pulses.at(-1), [0]);
});

test("theme settings configure the renderer and live-only skips catalog requests", () => {
    let stop;
    let analysisRequests = 0;
    const configurations = [];
    const poses = [];
    const playback = { playing: true, positionMs: 1200, track: { catalogId: "321" } };
    const settings = {
        "motion-strength": 65, "vocal-smoothing": 100, "timing-trim": -24,
        "sync-source": "Live audio", "motion-quality": "Balanced", "beat-pulses": false
    };
    const manifest = JSON.parse(fs.readFileSync(theme("manifest.json"), "utf8"));
    const defaults = Object.fromEntries(manifest.settings.map(spec => [spec.key, spec.default]));
    vm.runInNewContext(fs.readFileSync(theme("main.js"), "utf8"), {
        setInterval() { return 2; }, clearInterval() {},
        setTimeout() { assert.fail("Live-only mode needs no catalog timer"); },
        clearTimeout() {},
        Ampify: {
            ready: { then: callback => callback() },
            config: { get: key => settings[key] ?? defaults[key] },
            log() {},
            music: {
                async analysis() { ++analysisRequests; return {}; },
                coverBeatLevel(...pose) { poses.push(pose); },
                coverMotionSettings(...values) { configurations.push(values); }
            },
            player: { state: () => playback },
            onStop(callback) { stop = callback; }
        }
    });
    assert.deepEqual(configurations[0], [0.65, 1, -24, 1, false, true, true]);
    assert.equal(analysisRequests, 0);
    assert.deepEqual(poses.at(-1), [null]);
    stop();
    assert.deepEqual(configurations.at(-1), [null]);
});

test("faster sections move farther in the same time and beat boundaries keep the drift continuous", () => {
    const context = { Ampify: { ready: { then() {} } } };
    vm.createContext(context);
    vm.runInContext(fs.readFileSync(theme("main.js"), "utf8"), context);
    const pose = vm.runInContext(`interval => {
        beats = [0, interval, interval * 2, interval * 3];
        return [coverMotionAt(interval - 0.001), ...Array.from({length: 21},
            (_, frame) => coverMotionAt(interval + frame * 12))];
    }`, context);
    const [before, ...fast] = pose(350);
    const [, ...slow] = pose(800);
    const movement = (a, b) => Math.hypot(a[1] - b[1], a[2] - b[2], a[3] - b[3]);
    const distance = frames => frames.slice(1).reduce((sum, frame, i) => sum + movement(frames[i], frame), 0);
    assert.ok(movement(before, fast[0]) < 0.001);
    assert.ok(distance(fast) > distance(slow));
});

test("the master toggle enables all seven extra effects together", () => {
    const configurations = [];
    vm.runInNewContext(fs.readFileSync(theme("main.js"), "utf8"), {
        setInterval() { return 2; }, clearTimeout() {},
        Ampify: {
            ready: { then: callback => callback() },
            config: { get: key => ({ "extra-artwork-effects": true, "sync-source": "Live audio" })[key] },
            music: {
                coverBeatLevel() {},
                coverMotionSettings(...values) { configurations.push(values); }
            },
            onStop() {}
        }
    });
    assert.deepEqual(configurations[0], [1, .85, 0, 1, true, true, false, 127]);
});

test("the pulse follows beat timestamps across a tempo change and releases control in a gap", () => {
    const context = vm.createContext({ Ampify: { ready: { then() {} } } });
    vm.runInContext(fs.readFileSync(theme("main.js"), "utf8"), context);
    const sample = vm.runInContext(`position => {
        beats = [0, 350, 700, 1050, 1650, 2250, 5000];
        bars = [0, 1050, 2250];
        return coverMotionAt(position);
    }`, context);
    for (const hit of [350, 700, 1050, 1650]) {
        assert.ok(sample(hit)[0] > sample(hit - 25)[0]);
        assert.ok(sample(hit)[0] > sample(hit + 60)[0]);
    }
    assert.equal(sample(3000), null);
    assert.ok(sample(700)[4] > sample(1650)[4]);
    assert.deepEqual(sample(713), sample(713));
});

test("motion settings update live without duplicate catalog timers", () => {
    const values = { "sync-source": "Automatic", "instrument-motion": false };
    const configured = [];
    const poses = [];
    const timers = new Map();
    let changeSettings, stop, id = 0;
    vm.runInNewContext(fs.readFileSync(theme("main.js"), "utf8"), {
        setTimeout(callback) { timers.set(++id, callback); return id; },
        clearTimeout(key) { timers.delete(key); },
        setInterval(callback) { changeSettings = callback; return 10; },
        clearInterval(key) { assert.equal(key, 10); },
        Ampify: {
            ready: { then: callback => callback() },
            config: { get: key => values[key] },
            music: {
                coverMotionSettings(...args) { configured.push(args); },
                coverBeatLevel(...args) { poses.push(args); }
            },
            onStop(callback) { stop = callback; }
        }
    });
    assert.equal(timers.size, 1);
    changeSettings();
    assert.equal(configured.length, 1);
    Object.assign(values, { "motion-strength": 70, "beat-pulses": false, "vocal-smoothing": 75,
                            "timing-trim": -10, "motion-quality": "Balanced", "extra-artwork-effects": true });
    changeSettings();
    assert.deepEqual(configured.at(-1), [.7, .75, -10, 0, false, true, true, 127]);
    assert.equal(timers.size, 1);
    values["sync-source"] = "Live audio";
    changeSettings();
    assert.equal(timers.size, 0);
    assert.deepEqual(poses.at(-1), [null]);
    values["moving-artwork"] = false;
    changeSettings();
    assert.equal(configured.at(-1)[0], 0);
    values["moving-artwork"] = true;
    values["sync-source"] = "Catalog when available";
    changeSettings();
    assert.equal(configured.at(-1)[3], 2);
    assert.equal(timers.size, 1);
    stop();
    assert.equal(timers.size, 0);
});