const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const vm = require("node:vm");
const { execFileSync } = require("node:child_process");

const script = readFileSync(join(__dirname, "..", "hazy-glass-native", "main.js"), "utf8");
function fixture(initialSettings = {}) {
    let clock = 10000, tick, observe, stop;
    const settings = { ...initialSettings }, orders = [], sources = [];
    const player = { playing: true, positionMs: 2000, track: { catalogId: "1" } };
    const song = { source: "song", bpm: 120, phase: 0, confidence: 1, beat: 1 };
    const sound = { source: "sound", bpm: 120, phase: 0, confidence: 0.5 };
    let rests = 0;
    const handlers = new Map();
    vm.runInNewContext(script, {
        Date: { now: () => clock },
        setInterval(fn) { tick = fn; return 1; },
        clearInterval() { tick = undefined; },
        Ampify: {
            ready: { then: fn => fn() },
            log() {},
            onStop(fn) { stop = fn; },
            config: { get: (key, fallback) => settings[key] ?? fallback },
            audio: { onFrame(fn) { observe = fn; return () => { observe = undefined; }; } },
            player: { state: () => player,
                on(name, fn) { handlers.set(name, fn); },
                off(name, fn) { assert.equal(handlers.get(name), fn); handlers.delete(name); } },
            music: {
                async analysis() {
                    return { 1: { beats: { beatsInMilliseconds: Array.from({ length: 40 }, (_, i) => i * 500),
                                           barsInMilliseconds: [0, 2000, 4000, 6000, 8000] } } };
                },
                beat({ source }) {
                    sources.push(source);
                    return { ...(source === "song" ? song : sound), positionMs: player.positionMs,
                             playing: player.playing, beats: [{ at: 0, bar: true }] };
                }
            },
            artwork: { play(poses) { orders.push(poses); return true; }, rest() { rests++; } }
        }
    });
    return { player, settings, orders, sources, song, sound, rests: () => rests, stop: () => stop(),
             tick: () => tick(), event: name => handlers.get(name)(), step(ms) { clock += ms; },
             frame(rms = 0.1) { observe({ rms, peak: rms, bands: Array(16).fill(0.75) }); } };
}

test("original catalog gesture is sent as native artwork poses and responds to pause, seek and toggle", async () => {
    const f = fixture();
    f.frame();
    f.tick();
    await new Promise(setImmediate);
    f.frame();
    f.tick();
    const poses = f.orders.at(-1);
    assert.ok(poses.some(p => p.scale > 1.01));
    assert.ok(poses.some(p => Math.abs(p.x) > 1 && Math.abs(p.rotate) > 0.05));
    assert.ok(poses.length < 128 && poses.every((p, i) => !i || p.at > poses[i - 1].at));
    f.player.positionMs = 6000;
    f.step(400);
    f.frame();
    f.tick();
    assert.notEqual(f.orders.at(-1)[0].x, poses[0].x);
    f.player.playing = false;
    f.event("statechange");
    assert.ok(f.rests() >= 2);
    const count = f.orders.length;
    f.tick();
    assert.equal(f.orders.length, count);
    f.player.playing = true;
    f.settings["moving-artwork"] = false;
    f.tick();
    assert.equal(f.orders.length, count);
    f.stop();
});

test("live-only uses the sound clock, and silence neutralizes every pose", () => {
    const f = fixture({ "sync-source": "Live audio" });
    f.frame();
    f.tick();
    assert.ok(f.sources.length > 0 && f.sources.every(source => source === "sound"));
    assert.ok(f.orders.at(-1)[0].scale > 1.02);
    f.step(500);
    f.frame(0);
    f.tick();
    assert.ok(f.orders.at(-1).slice(1).every(p => p.scale === 1 && p.x === 0 && p.y === 0 && p.rotate === 0));
});

test("publish exact beat accents between compositor samples", async () => {
    const f = fixture();
    f.frame();
    await new Promise(setImmediate);
    f.tick();
    const poses = f.orders.at(-1);
    // At 2000 ms, the compensated catalog marker at 2000 arrives 125 ms into the pose window.
    assert.ok(poses.some(p => p.at === 125));
    assert.equal(poses[0].at, 12);
    assert.equal(poses.at(-1).at, 500);
    f.stop();
});
test("pan, tilt, lift and pulse match the original catalog curves at the same audio position", () => {
    const original = execFileSync("git", ["show", "v1.6.2:hazy-glass-native/main.js"], { cwd: join(__dirname, ".."), encoding: "utf8" });
    const load = source => {
        const context = vm.createContext({ Ampify: { ready: { then() {} } } });
        vm.runInContext(source, context);
        return vm.runInContext(`(position) => {
            beats = [0, 350, 695, 1050, 1650, 2240, 2840, 3440, 4040, 4640, 5240];
            bars = [0, 1650, 4040];
            return JSON.stringify(coverMotionAt(position));
        }`, context);
    };
    const match = load(original), port = load(script);
    for (let position = 0; position < 5850; position += 7) assert.equal(port(position), match(position));
});
test("catalog offset only adapts to consistent live hits and changes gradually", () => {
    const context = vm.createContext({ Ampify: { ready: { then() {} } } });
    vm.runInContext(script, context);
    const check = vm.runInContext(`() => {
        beats = Array.from({ length: 32 }, (_, i) => i * 500);
        const song = { source: "song", confidence: 1 };
        for (let i = 1; i <= 8; i++) {
            refineCatalogDelay({ confidence: .55, last: -18 }, song, i * 500 + 285, 1);
        }
        const afterOffbeats = catalogDelayMs;
        for (let i = 1; i <= 5; i++) {
            refineCatalogDelay({ confidence: .55, last: -18 }, song, i * 500 + 157, 1);
        }
        return [afterOffbeats, catalogDelayMs];
    }`, context);
    assert.deepEqual(Array.from(check()), [125, 128]);
});