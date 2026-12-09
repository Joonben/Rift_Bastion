// ===== RIFT BASTION — Audio System =====

const GameAudio = (() => {
    let ctx = null;
    let masterGain = null;
    let sfxGain = null;
    let musicGain = null;

    let masterVol = 0.7;
    let sfxVol = 0.8;
    let musicVol = 0.4;
    let muted = false;

    // Music state
    let musicOscs = [];
    let musicLFOs = [];
    let musicPlaying = false;

    // Sound buffer pool
    const soundBuffers = {};
    const POOL_SIZE = 4;

    // ---- Initialization ----

    function init() {
        if (ctx) return true;
        const AudioCtx = typeof window !== 'undefined' ? (window.AudioContext || window.webkitAudioContext) : null;
        if (!AudioCtx) {
            console.warn('[Audio] Web Audio API tidak tersedia; game berjalan tanpa audio.');
            return false;
        }
        try {
            ctx = new AudioCtx();
            masterGain = ctx.createGain();
            masterGain.gain.value = masterVol;
            masterGain.connect(ctx.destination);
            sfxGain = ctx.createGain();
            sfxGain.gain.value = sfxVol;
            sfxGain.connect(masterGain);
            musicGain = ctx.createGain();
            musicGain.gain.value = musicVol;
            musicGain.connect(masterGain);
            _generateAllBuffers();
            return true;
        } catch (e) {
            console.warn('[Audio] Inisialisasi audio gagal; melanjutkan tanpa audio:', e);
            try { if (ctx && ctx.close) ctx.close(); } catch (_) {}
            ctx = masterGain = sfxGain = musicGain = null;
            return false;
        }
    }

    function _ensureCtx() {
        if (!ctx) init();
        if (ctx && ctx.state === 'suspended') ctx.resume().catch(err => console.warn('[Audio] Resume ditolak:', err));
    }

    // ---- Volume Controls ----

    function setMasterVolume(v) {
        masterVol = Math.max(0, Math.min(1, v));
        if (masterGain) masterGain.gain.value = muted ? 0 : masterVol;
    }

    function setSfxVolume(v) {
        sfxVol = Math.max(0, Math.min(1, v));
        if (sfxGain) sfxGain.gain.value = sfxVol;
    }

    function setMusicVolume(v) {
        musicVol = Math.max(0, Math.min(1, v));
        if (musicGain) musicGain.gain.value = musicVol;
    }

    function toggleMute() {
        muted = !muted;
        if (masterGain) masterGain.gain.value = muted ? 0 : masterVol;
        return muted;
    }

    function isMutedFn() {
        return muted;
    }

    // ---- Buffer Generation Helpers ----

    function _createBuffer(duration, fn) {
        const sampleRate = ctx.sampleRate;
        const length = Math.floor(sampleRate * duration);
        const buffer = ctx.createBuffer(1, length, sampleRate);
        const data = buffer.getChannelData(0);
        fn(data, sampleRate, length);
        return buffer;
    }

    function _noise(length) {
        const arr = new Float32Array(length);
        for (let i = 0; i < length; i++) arr[i] = Math.random() * 2 - 1;
        return arr;
    }

    // ---- Procedural Sound Generators ----

    function _genShootPulse() {
        return _createBuffer(0.1, (data, sr, len) => {
            for (let i = 0; i < len; i++) {
                const t = i / sr;
                const env = Math.exp(-t * 40);
                const freq = 1200 - t * 8000;
                data[i] = Math.sin(2 * Math.PI * freq * t) * env * 0.5;
            }
        });
    }

    function _genShootScatter() {
        return _createBuffer(0.15, (data, sr, len) => {
            const noiseArr = _noise(len);
            for (let i = 0; i < len; i++) {
                const t = i / sr;
                const env = Math.exp(-t * 25);
                const osc = Math.sin(2 * Math.PI * 600 * t) * 0.4;
                data[i] = (osc + noiseArr[i] * 0.35) * env;
            }
        });
    }

    function _genShootRail() {
        return _createBuffer(0.35, (data, sr, len) => {
            for (let i = 0; i < len; i++) {
                const t = i / sr;
                const ramp = Math.min(t * 8, 1);
                const decay = t > 0.2 ? Math.exp(-(t - 0.2) * 15) : 1;
                const freq = 200 + ramp * 1800;
                const osc1 = Math.sin(2 * Math.PI * freq * t);
                const osc2 = Math.sin(2 * Math.PI * (freq * 1.5) * t) * 0.3;
                data[i] = (osc1 + osc2) * ramp * decay * 0.4;
            }
        });
    }

    function _genEnemyHit() {
        return _createBuffer(0.08, (data, sr, len) => {
            const noiseArr = _noise(len);
            for (let i = 0; i < len; i++) {
                const t = i / sr;
                const env = Math.exp(-t * 50);
                const thud = Math.sin(2 * Math.PI * 150 * t) * 0.6;
                data[i] = (thud + noiseArr[i] * 0.25) * env;
            }
        });
    }

    function _genEnemyDestroy() {
        return _createBuffer(0.4, (data, sr, len) => {
            const noiseArr = _noise(len);
            for (let i = 0; i < len; i++) {
                const t = i / sr;
                const env = Math.exp(-t * 6);
                const bass = Math.sin(2 * Math.PI * (80 - t * 60) * t) * 0.5;
                const crackle = noiseArr[i] * Math.exp(-t * 10) * 0.5;
                data[i] = (bass + crackle) * env;
            }
        });
    }

    function _genBaseDestroy() {
        return _createBuffer(0.7, (data, sr, len) => {
            const noiseArr = _noise(len);
            for (let i = 0; i < len; i++) {
                const t = i / sr;
                const env = Math.exp(-t * 3);
                const bass = Math.sin(2 * Math.PI * (60 - t * 30) * t) * 0.6;
                const mid = Math.sin(2 * Math.PI * 200 * t) * Math.exp(-t * 8) * 0.3;
                const noise = noiseArr[i] * Math.exp(-t * 5) * 0.4;
                data[i] = (bass + mid + noise) * env;
            }
        });
    }

    function _genDash() {
        return _createBuffer(0.2, (data, sr, len) => {
            const noiseArr = _noise(len);
            for (let i = 0; i < len; i++) {
                const t = i / sr;
                const sweep = Math.sin(2 * Math.PI * (300 + t * 3000) * t) * 0.2;
                const whoosh = noiseArr[i] * Math.sin(Math.PI * t / 0.2) * 0.35;
                data[i] = sweep + whoosh;
            }
        });
    }

    function _genOverheat() {
        return _createBuffer(0.3, (data, sr, len) => {
            for (let i = 0; i < len; i++) {
                const t = i / sr;
                const pulse = Math.sin(2 * Math.PI * 20 * t) > 0 ? 1 : 0;
                const tone = Math.sin(2 * Math.PI * 880 * t) * 0.3 +
                    Math.sin(2 * Math.PI * 660 * t) * 0.2;
                const env = 1 - t / 0.3;
                data[i] = tone * pulse * env;
            }
        });
    }

    function _genShardPickup() {
        return _createBuffer(0.25, (data, sr, len) => {
            for (let i = 0; i < len; i++) {
                const t = i / sr;
                const env = Math.sin(Math.PI * t / 0.25) * Math.exp(-t * 4);
                const f1 = 800 + t * 1600;
                const f2 = 1200 + t * 2000;
                data[i] = (Math.sin(2 * Math.PI * f1 * t) * 0.3 +
                    Math.sin(2 * Math.PI * f2 * t) * 0.2) * env;
            }
        });
    }

    function _genForgeUpgrade() {
        return _createBuffer(0.5, (data, sr, len) => {
            for (let i = 0; i < len; i++) {
                const t = i / sr;
                const env = Math.sin(Math.PI * t / 0.5) * 0.8;
                const f = 400 + t * 800;
                const o1 = Math.sin(2 * Math.PI * f * t) * 0.3;
                const o2 = Math.sin(2 * Math.PI * (f * 1.25) * t) * 0.2;
                const o3 = Math.sin(2 * Math.PI * (f * 1.5) * t) * 0.15;
                const shimmer = Math.sin(2 * Math.PI * 3000 * t) * Math.exp(-t * 8) * 0.1;
                data[i] = (o1 + o2 + o3 + shimmer) * env;
            }
        });
    }

    function _genUIClick() {
        return _createBuffer(0.04, (data, sr, len) => {
            for (let i = 0; i < len; i++) {
                const t = i / sr;
                const env = Math.exp(-t * 100);
                data[i] = Math.sin(2 * Math.PI * 1000 * t) * env * 0.3;
            }
        });
    }

    function _genUIHover() {
        return _createBuffer(0.03, (data, sr, len) => {
            for (let i = 0; i < len; i++) {
                const t = i / sr;
                const env = Math.exp(-t * 120);
                data[i] = Math.sin(2 * Math.PI * 1800 * t) * env * 0.12;
            }
        });
    }

    function _genGameOver() {
        return _createBuffer(0.8, (data, sr, len) => {
            for (let i = 0; i < len; i++) {
                const t = i / sr;
                const env = Math.exp(-t * 2.5);
                const f = 500 - t * 400;
                const o1 = Math.sin(2 * Math.PI * f * t) * 0.35;
                const o2 = Math.sin(2 * Math.PI * (f * 0.75) * t) * 0.25;
                const rumble = Math.sin(2 * Math.PI * 50 * t) * Math.exp(-t * 4) * 0.2;
                data[i] = (o1 + o2 + rumble) * env;
            }
        });
    }

    function _genVictory() {
        return _createBuffer(0.6, (data, sr, len) => {
            for (let i = 0; i < len; i++) {
                const t = i / sr;
                const env = Math.sin(Math.PI * t / 0.6) * 0.7;
                // Three ascending notes blended
                const note = Math.floor(t / 0.2);
                const freqs = [523, 659, 784]; // C5, E5, G5
                const f = freqs[Math.min(note, 2)];
                const o1 = Math.sin(2 * Math.PI * f * t) * 0.3;
                const o2 = Math.sin(2 * Math.PI * (f * 2) * t) * 0.15;
                data[i] = (o1 + o2) * env;
            }
        });
    }

    function _genRaidAlarm() {
        return _createBuffer(0.6, (data, sr, len) => {
            for (let i = 0; i < len; i++) {
                const t = i / sr;
                const pulse = Math.sin(2 * Math.PI * 6 * t) > 0 ? 1 : 0.3;
                const env = 1 - t / 0.6;
                const tone = Math.sin(2 * Math.PI * 520 * t) * 0.3 +
                    Math.sin(2 * Math.PI * 740 * t) * 0.2;
                data[i] = tone * pulse * env;
            }
        });
    }

    function _genNexusHit() {
        return _createBuffer(0.25, (data, sr, len) => {
            const noiseArr = _noise(len);
            for (let i = 0; i < len; i++) {
                const t = i / sr;
                const env = Math.exp(-t * 12);
                const deep = Math.sin(2 * Math.PI * 80 * t) * 0.5;
                const shield = Math.sin(2 * Math.PI * 400 * t) * Math.exp(-t * 20) * 0.3;
                const impact = noiseArr[i] * Math.exp(-t * 30) * 0.25;
                data[i] = (deep + shield + impact) * env;
            }
        });
    }

    function _genPlayerHit() {
        return _createBuffer(0.15, (data, sr, len) => {
            const noiseArr = _noise(len);
            for (let i = 0; i < len; i++) {
                const t = i / sr;
                const env = Math.exp(-t * 18);
                const tone = Math.sin(2 * Math.PI * 250 * t) * 0.4;
                const buzz = Math.sin(2 * Math.PI * 120 * t) *
                    Math.sin(2 * Math.PI * 30 * t) * 0.3;
                const crunch = noiseArr[i] * Math.exp(-t * 25) * 0.2;
                data[i] = (tone + buzz + crunch) * env;
            }
        });
    }

    // ---- Generate All Buffers ----

    function _generateAllBuffers() {
        const generators = {
            shoot_pulse: _genShootPulse,
            shoot_scatter: _genShootScatter,
            shoot_rail: _genShootRail,
            enemy_hit: _genEnemyHit,
            enemy_destroy: _genEnemyDestroy,
            base_destroy: _genBaseDestroy,
            dash: _genDash,
            overheat: _genOverheat,
            shard_pickup: _genShardPickup,
            forge_upgrade: _genForgeUpgrade,
            ui_click: _genUIClick,
            ui_hover: _genUIHover,
            game_over: _genGameOver,
            victory: _genVictory,
            raid_alarm: _genRaidAlarm,
            nexus_hit: _genNexusHit,
            player_hit: _genPlayerHit
        };

        for (const name in generators) {
            soundBuffers[name] = {
                buffer: generators[name](),
                pool: [],
                poolIndex: 0
            };
        }
    }

    // ---- Play Sound ----

    function play(soundName) {
        _ensureCtx();
        if (!ctx) return;
        const entry = soundBuffers[soundName];
        if (!entry || !entry.buffer) return;

        try {
            const source = ctx.createBufferSource();
            source.buffer = entry.buffer;
            source.connect(sfxGain);
            source.start(0);

        // Track in pool for overlap management
        if (entry.pool.length < POOL_SIZE) {
            entry.pool.push(source);
        } else {
            // Stop oldest if pool full
            const oldest = entry.pool[entry.poolIndex];
            try { oldest.stop(); } catch (e) { /* already stopped */ }
            entry.pool[entry.poolIndex] = source;
        }
        entry.poolIndex = (entry.poolIndex + 1) % POOL_SIZE;

        // Cleanup reference after playback
            source.onended = () => { try { source.disconnect(); } catch (_) {} };
        } catch (e) {
            console.warn(`[Audio] Gagal memutar efek ${soundName}:`, e);
        }
    }

    // ---- Background Music (Generative Ambient Drone) ----

    function startMusic() {
        _ensureCtx();
        if (!ctx || musicPlaying) return;
        musicPlaying = true;

        // Drone root frequencies
        const droneFreqs = [55, 82.5, 110]; // A1, ~E2, A2
        const lfoRates = [0.07, 0.11, 0.05];

        for (let i = 0; i < droneFreqs.length; i++) {
            // Main oscillator
            const osc = ctx.createOscillator();
            osc.type = i === 0 ? 'sawtooth' : 'sine';
            osc.frequency.value = droneFreqs[i];

            // Gain for this voice
            const voiceGain = ctx.createGain();
            voiceGain.gain.value = i === 0 ? 0.06 : 0.08;

            // Low-pass filter for warmth
            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = 300 + i * 100;
            filter.Q.value = 1;

            // LFO to modulate filter cutoff
            const lfo = ctx.createOscillator();
            lfo.type = 'sine';
            lfo.frequency.value = lfoRates[i];

            const lfoGain = ctx.createGain();
            lfoGain.gain.value = 100 + i * 50;

            lfo.connect(lfoGain);
            lfoGain.connect(filter.frequency);

            // Also modulate volume slightly with another LFO
            const lfoVol = ctx.createOscillator();
            lfoVol.type = 'sine';
            lfoVol.frequency.value = lfoRates[i] * 0.5;
            const lfoVolGain = ctx.createGain();
            lfoVolGain.gain.value = 0.02;
            lfoVol.connect(lfoVolGain);
            lfoVolGain.connect(voiceGain.gain);

            osc.connect(filter);
            filter.connect(voiceGain);
            voiceGain.connect(musicGain);

            osc.start();
            lfo.start();
            lfoVol.start();

            musicOscs.push(osc, lfo, lfoVol);
            musicLFOs.push(lfoGain, lfoVolGain, voiceGain, filter);
        }
    }

    function stopMusic() {
        if (!musicPlaying) return;
        musicPlaying = false;

        // Stop all oscillators
        for (const osc of musicOscs) {
            try { osc.stop(); } catch (e) { /* already stopped */ }
            try { osc.disconnect(); } catch (e) { /* ignore */ }
        }

        // Disconnect all nodes
        for (const node of musicLFOs) {
            try { node.disconnect(); } catch (e) { /* ignore */ }
        }

        musicOscs = [];
        musicLFOs = [];
    }

    // ---- Public API ----

    return {
        init,
        play,
        setMasterVolume,
        setSfxVolume,
        setMusicVolume,
        toggleMute,
        isMuted: isMutedFn,
        startMusic,
        stopMusic
    };
})();

// Attach to window and provide Audio fallback
if (typeof window !== 'undefined') {
    window.GameAudio = GameAudio;
    window.AudioSystem = GameAudio;
    try {
        if (typeof window.Audio !== 'undefined') {
            window.Audio.play = (name) => GameAudio.play(name);
            window.Audio.init = () => GameAudio.init();
            window.Audio.setMasterVolume = (v) => GameAudio.setMasterVolume(v);
            window.Audio.setSfxVolume = (v) => GameAudio.setSfxVolume(v);
            window.Audio.setMusicVolume = (v) => GameAudio.setMusicVolume(v);
            window.Audio.toggleMute = () => GameAudio.toggleMute();
            window.Audio.isMuted = () => GameAudio.isMuted();
            window.Audio.startMusic = () => GameAudio.startMusic();
            window.Audio.stopMusic = () => GameAudio.stopMusic();
        }
    } catch(e) {}
}
