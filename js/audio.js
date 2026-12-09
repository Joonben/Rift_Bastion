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
        _applyBgmVolume();
    }

    function setSfxVolume(v) {
        sfxVol = Math.max(0, Math.min(1, v));
        if (sfxGain) sfxGain.gain.value = sfxVol;
    }

    function setMusicVolume(v) {
        musicVol = Math.max(0, Math.min(1, v));
        if (musicGain) musicGain.gain.value = musicVol;
        _applyBgmVolume();
        _syncWidget();
    }

    function toggleMute() {
        muted = !muted;
        if (masterGain) masterGain.gain.value = muted ? 0 : masterVol;
        _applyBgmVolume();
        _syncWidget();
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

    // ---- Background Music (file-based BGM) ----

    const TRACKS = {
        menu:  'assets/audio/dungeon_boss.mp3',   // saat game dibuka / main menu
        stage: 'assets/audio/sour_rock.mp3'       // saat stage dimulai
    };
    const trackEls = {};
    let currentTrack = null;   // lagu yang sedang diputar
    let wantedTrack = null;    // lagu yang diminta terakhir
    let unlockBound = false;

    function _getTrack(name) {
        if (!trackEls[name]) {
            const el = new Audio(TRACKS[name]);
            el.loop = true;
            el.preload = 'auto';
            trackEls[name] = el;
        }
        return trackEls[name];
    }

    function _applyBgmVolume() {
        const v = muted ? 0 : Math.max(0, Math.min(1, masterVol * musicVol));
        for (const k in trackEls) trackEls[k].volume = v;
    }

    // Browser memblokir autoplay sebelum ada interaksi; kalau diblokir,
    // musik dimulai pada klik / tombol keyboard pertama.
    function _waitForUnlock() {
        if (unlockBound) return;
        unlockBound = true;
        const unlock = () => {
            ['click', 'keydown'].forEach(ev => document.removeEventListener(ev, unlock));
            unlockBound = false;
            if (wantedTrack) playMusic(wantedTrack);
        };
        ['click', 'keydown'].forEach(ev => document.addEventListener(ev, unlock));
    }

    function playMusic(name) {
        if (!TRACKS[name]) return;
        wantedTrack = name;
        if (currentTrack && currentTrack !== name) {
            const old = trackEls[currentTrack];
            old.pause();
            old.currentTime = 0;
            currentTrack = null;
        }
        const el = _getTrack(name);
        _applyBgmVolume();
        currentTrack = name;
        const p = el.play();
        if (p && p.catch) {
            p.catch(err => {
                if (currentTrack === name) currentTrack = null;
                if (err && err.name === 'NotAllowedError') _waitForUnlock();
            });
        }
    }

    function startMusic() { playMusic('stage'); }   // dipakai tombol INITIALIZE MISSION

    function stopMusic() {
        if (currentTrack && trackEls[currentTrack]) {
            trackEls[currentTrack].pause();
            trackEls[currentTrack].currentTime = 0;
        }
        currentTrack = null;
        wantedTrack = null;
    }

    function pauseMusic() {
        if (currentTrack && trackEls[currentTrack]) trackEls[currentTrack].pause();
    }

    function resumeMusic() {
        if (currentTrack && trackEls[currentTrack]) trackEls[currentTrack].play().catch(() => {});
    }

    // ---- Widget volume (tombol mute + slider, pojok kanan atas) ----

    function _syncWidget() {
        const s = document.getElementById('bgm-slider');
        if (s) s.value = musicVol;
        const b = document.getElementById('bgm-mute');
        if (b) b.textContent = muted ? '🔇' : (musicVol === 0 ? '🔈' : '🔊');
        const ms = document.getElementById('music-vol');    // slider di Settings
        if (ms) ms.value = musicVol;
        const mt = document.getElementById('mute-toggle');  // checkbox di Settings
        if (mt) mt.checked = muted;
    }

    function _buildVolumeWidget() {
        if (document.getElementById('bgm-widget')) return;

        const style = document.createElement('style');
        style.textContent = `
        #bgm-widget{position:fixed;top:10px;right:10px;z-index:1000;display:flex;align-items:center;gap:8px;
            padding:6px 10px;background:rgba(5,15,30,.75);border:1px solid rgba(0,255,255,.4);border-radius:6px}
        #bgm-widget button{background:none;border:0;color:#8ff;font-size:18px;cursor:pointer;padding:0 2px;line-height:1}
        #bgm-widget input[type=range]{width:90px;cursor:pointer}`;
        document.head.appendChild(style);

        const box = document.createElement('div');
        box.id = 'bgm-widget';
        box.innerHTML = `
            <button id="bgm-mute" type="button" tabindex="-1" title="Mute / Unmute"></button>
            <input id="bgm-slider" type="range" min="0" max="1" step="0.05" tabindex="-1" title="Volume musik">`;
        document.body.appendChild(box);

        const btn = box.querySelector('#bgm-mute');
        const slider = box.querySelector('#bgm-slider');

        // Cegah fokus tersangkut supaya Space / panah (kontrol game) tidak mengubah widget
        btn.addEventListener('mousedown', e => e.preventDefault());
        btn.addEventListener('click', () => toggleMute());
        slider.addEventListener('input', e => setMusicVolume(parseFloat(e.target.value)));
        slider.addEventListener('change', () => slider.blur());

        _syncWidget();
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
        stopMusic,
        playMusic,
        pauseMusic,
        resumeMusic,
        _buildVolumeWidget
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

// Saat game dibuka: putar musik menu + tampilkan widget volume
(function bootAudio() {
    // const boot = () => {
    //     GameAudio._buildVolumeWidget();
    //     GameAudio.playMusic('menu');
    // };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
})();