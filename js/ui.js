// ===== RIFT BASTION — UI Management System =====

const UI = {
    elements: {},
    minimapCanvas: null,

    init() {
        // Cache DOM elements
        this.elements = {
            hud: document.getElementById('hud'),
            hpBar: document.getElementById('hp-bar'),
            nexusBar: document.getElementById('nexus-bar'),
            heatBar: document.getElementById('heat-bar'),
            staminaBar: document.getElementById('stamina-bar'),
            levelTxt: document.getElementById('level-txt'),
            phaseTxt: document.getElementById('phase-txt'),
            shardTxt: document.getElementById('shard-txt'),
            raidTimerTxt: document.getElementById('raid-timer-txt'),
            basesTxt: document.getElementById('bases-txt'),
            killsTxt: document.getElementById('kills-txt'),
            weaponsContainer: document.getElementById('weapons-ui'),
            minimap: document.getElementById('minimap'),

            mainMenu: document.getElementById('main-menu'),
            pauseMenu: document.getElementById('pause-menu'),
            forgeMenu: document.getElementById('forge-menu'),
            endMenu: document.getElementById('end-menu'),
            howToModal: document.getElementById('how-to-modal'),
            settingsModal: document.getElementById('settings-modal'),
            creditsModal: document.getElementById('credits-modal'),

            btnPlay: document.getElementById('btn-play'),
            btnHowTo: document.getElementById('btn-howto'),
            btnSettings: document.getElementById('btn-settings'),
            btnCredits: document.getElementById('btn-credits'),
            diffSelect: document.getElementById('diff-opt'),
            sectorSelect: document.getElementById('sector-opt'),

            btnResume: document.getElementById('btn-resume'),
            btnRestartPause: document.getElementById('btn-restart'),
            btnSettingsPause: document.getElementById('btn-settings-pause'),
            btnQuitPause: document.getElementById('btn-quit'),

            forgeShards: document.getElementById('forge-shards'),
            btnNextLevel: document.getElementById('btn-next-level'),
            upgradeButtons: document.querySelectorAll('.upg-btn'),

            endTitle: document.getElementById('end-title'),
            endSubtitle: document.getElementById('end-subtitle'),
            endStats: document.getElementById('end-stats'),
            endGrade: document.getElementById('end-grade'),
            btnRestartEnd: document.getElementById('btn-restart-end'),
            btnMenuEnd: document.getElementById('btn-menu-end'),

            // Modals close buttons
            btnCloseHowTo: document.getElementById('btn-close-howto'),
            btnCloseSettings: document.getElementById('btn-close-settings'),
            btnCloseCredits: document.getElementById('btn-close-credits'),

            // Audio sliders
            masterVolSlider: document.getElementById('master-vol'),
            sfxVolSlider: document.getElementById('sfx-vol'),
            musicVolSlider: document.getElementById('music-vol'),
            muteToggle: document.getElementById('mute-toggle')
        };

        this.minimapCanvas = this.elements.minimap;

        this.bindEvents();
        this.buildWeaponsUI();
    },

    bindEvents() {
        const E = this.elements;

        // Button Click Sound Helper
        const playBtnSound = () => {
            if (typeof GameAudio !== 'undefined') GameAudio.play('ui_click');
        };

        // Main Menu
        if (E.btnPlay) {
            E.btnPlay.addEventListener('click', () => {
                playBtnSound();
                if (typeof GameAudio !== 'undefined') {
                    GameAudio.init();
                    GameAudio.playMusic('stage');   // stage dimulai -> Sour Rock
                }
                const diffName = E.diffSelect ? E.diffSelect.value : 'Normal';
                const sectorVal = E.sectorSelect ? parseInt(E.sectorSelect.value, 10) : 1;
                Game.startNewGame(diffName);
                if (sectorVal > 1) {
                    Game.startLevel(sectorVal);
                }
            });
        }

        if (E.btnHowTo) {
            E.btnHowTo.addEventListener('click', () => {
                playBtnSound();
                this.showModal('howToModal');
            });
        }

        if (E.btnSettings) {
            E.btnSettings.addEventListener('click', () => {
                playBtnSound();
                this.showModal('settingsModal');
            });
        }

        if (E.btnCredits) {
            E.btnCredits.addEventListener('click', () => {
                playBtnSound();
                this.showModal('creditsModal');
            });
        }

        // Modals close buttons
        if (E.btnCloseHowTo) {
            E.btnCloseHowTo.addEventListener('click', () => {
                playBtnSound();
                this.hideModal('howToModal');
            });
        }
        if (E.btnCloseSettings) {
            E.btnCloseSettings.addEventListener('click', () => {
                playBtnSound();
                this.hideModal('settingsModal');
            });
        }
        if (E.btnCloseCredits) {
            E.btnCloseCredits.addEventListener('click', () => {
                playBtnSound();
                this.hideModal('creditsModal');
            });
        }

        // Pause Menu
        if (E.btnResume) {
            E.btnResume.addEventListener('click', () => {
                playBtnSound();
                Game.togglePause();
            });
        }
        if (E.btnRestartPause) {
            E.btnRestartPause.addEventListener('click', () => {
                playBtnSound();
                Game.startNewGame(Game.difficultyName);
            });
        }
        if (E.btnSettingsPause) {
            E.btnSettingsPause.addEventListener('click', () => {
                playBtnSound();
                this.showModal('settingsModal');
            });
        }
        if (E.btnQuitPause) {
            E.btnQuitPause.addEventListener('click', () => {
                playBtnSound();
                Game.returnToTitle();
            });
        }

        // Forge Menu
        if (E.upgradeButtons) {
            E.upgradeButtons.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const upgradeType = btn.getAttribute('data-up');
                    Game.buyUpgrade(upgradeType);
                });
            });
        }
        if (E.btnNextLevel) {
            E.btnNextLevel.addEventListener('click', () => {
                playBtnSound();
                Game.proceedToNextLevel();
            });
        }

        // End Game Menu
        if (E.btnRestartEnd) {
            E.btnRestartEnd.addEventListener('click', () => {
                playBtnSound();
                Game.startNewGame(Game.difficultyName);
            });
        }
        if (E.btnMenuEnd) {
            E.btnMenuEnd.addEventListener('click', () => {
                playBtnSound();
                Game.returnToTitle();
            });
        }

        // Settings Sliders
        if (E.masterVolSlider) {
            E.masterVolSlider.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                if (typeof GameAudio !== 'undefined') GameAudio.setMasterVolume(val);
            });
        }
        if (E.sfxVolSlider) {
            E.sfxVolSlider.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                if (typeof GameAudio !== 'undefined') GameAudio.setSfxVolume(val);
            });
        }
        if (E.musicVolSlider) {
            E.musicVolSlider.addEventListener('input', (e) => {
                const val = parseFloat(e.target.value);
                if (typeof GameAudio !== 'undefined') GameAudio.setMusicVolume(val);
            });
        }
        if (E.muteToggle) {
            E.muteToggle.addEventListener('change', (e) => {
                if (typeof GameAudio !== 'undefined') GameAudio.toggleMute();
            });
        }
    },

    buildWeaponsUI() {
        const container = this.elements.weaponsContainer;
        if (!container) return;
        container.innerHTML = '';

        const weaponSpriteKeys = ['pulse_blaster', 'scatter_burst', 'rail_lancer'];

        CONFIG.WEAPONS.forEach((w, index) => {
            const btn = document.createElement('div');
            btn.className = `weapon-slot ${index === 0 ? 'active' : ''}`;
            btn.id = `weapon-slot-${index}`;

            // Try to use weapon sprite image
            let iconHtml = '';
            const sprKey = weaponSpriteKeys[index];
            if (typeof Sprites !== 'undefined' && Sprites.loaded && Sprites.get(sprKey)) {
                iconHtml = `<img class="w-icon" src="${Sprites.manifest[sprKey]}" alt="${w.name}" />`;
            } else {
                iconHtml = `<div class="w-indicator" style="background: ${w.color}"></div>`;
            }

            btn.innerHTML = `
                <div class="key-badge">${index + 1}</div>
                <div class="weapon-info">
                    ${iconHtml}
                    <span class="w-name">${w.name}</span>
                </div>
            `;
            btn.addEventListener('click', () => {
                Player.switchWeapon(index);
                this.updateActiveWeapon(index);
            });
            container.appendChild(btn);
        });
    },

    updateActiveWeapon(activeIndex) {
        CONFIG.WEAPONS.forEach((w, index) => {
            const slot = document.getElementById(`weapon-slot-${index}`);
            if (slot) {
                if (index === activeIndex) slot.classList.add('active');
                else slot.classList.remove('active');
            }
        });
    },

    showScreen(screenName) {
        // Ganti musik sesuai layar: main menu -> Dungeon Boss, gameplay -> Sour Rock
        if (typeof GameAudio !== 'undefined') {
            if (screenName === 'mainMenu') GameAudio.playMusic('menu');
            else if (screenName === null) GameAudio.playMusic('stage');
        }

        const screens = ['mainMenu', 'pauseMenu', 'forgeMenu', 'endMenu'];
        screens.forEach(name => {
            if (this.elements[name]) {
                if (name === screenName) this.elements[name].classList.remove('hidden');
                else this.elements[name].classList.add('hidden');
            }
        });

        if (screenName === null) {
            // Gameplay active
            if (this.elements.hud) this.elements.hud.classList.remove('hidden');
        } else if (screenName === 'mainMenu') {
            if (this.elements.hud) this.elements.hud.classList.add('hidden');
        }
    },

    showModal(modalName) {
        if (this.elements[modalName]) {
            this.elements[modalName].classList.remove('hidden');
        }
    },

    hideModal(modalName) {
        if (this.elements[modalName]) {
            this.elements[modalName].classList.add('hidden');
        }
    },

    updateHUD(player, nexus, gameState) {
        const E = this.elements;

        // Player HP
        const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
        if (E.hpBar) E.hpBar.style.width = `${hpPct}%`;

        // Nexus HP
        const nexusPct = Math.max(0, Math.min(100, (nexus.hp / nexus.maxHp) * 100));
        if (E.nexusBar) E.nexusBar.style.width = `${nexusPct}%`;

        // Heat Bar
        const heatPct = Math.max(0, Math.min(100, player.heat));
        if (E.heatBar) {
            E.heatBar.style.width = `${heatPct}%`;
            if (player.overheat > 0) {
                E.heatBar.classList.add('overheat');
            } else {
                E.heatBar.classList.remove('overheat');
            }
        }

        // Stamina Bar
        const staminaPct = Math.max(0, Math.min(100, (player.stamina / player.maxStamina) * 100));
        if (E.staminaBar) E.staminaBar.style.width = `${staminaPct}%`;

        // Level & Phase
        if (E.levelTxt) E.levelTxt.textContent = `LEVEL ${gameState.level} / ${CONFIG.MAX_LEVELS}`;
        if (E.phaseTxt) {
            const raidersCount = Enemies.list.filter(n => n.isRaid).length;
            const phase = gameState.time < 3 ? 'PREP' : (raidersCount > 0 ? 'RAID' : 'SIEGE');
            E.phaseTxt.textContent = phase;
            if (phase === 'RAID') E.phaseTxt.className = 'phase-raid';
            else if (phase === 'PREP') E.phaseTxt.className = 'phase-prep';
            else E.phaseTxt.className = 'phase-siege';
        }

        // Counters
        if (E.shardTxt) E.shardTxt.textContent = gameState.shards;
        if (E.basesTxt) E.basesTxt.textContent = Bases.list.length;
        if (E.killsTxt) E.killsTxt.textContent = gameState.kills;
        if (E.raidTimerTxt) {
            const remaining = Math.max(0, Math.ceil(gameState.raidTimer));
            E.raidTimerTxt.textContent = `${remaining}s`;
        }

        // Active weapon highlight
        this.updateActiveWeapon(player.currentWeapon);

        // Minimap
        Renderer.renderMinimap(this.minimapCanvas, player, nexus, Bases.list, Enemies.list);
    },

    updateForge(shards, upgrades) {
        if (this.elements.forgeShards) {
            this.elements.forgeShards.textContent = shards;
        }

        // Update level badges on buttons
        const types = ['hp', 'cool', 'nx', 'st'];
        types.forEach(t => {
            const badge = document.getElementById(`ul-${t}`);
            if (badge) badge.textContent = upgrades[t] || 0;

            const btn = document.querySelector(`.upg-btn[data-up="${t}"]`);
            if (btn) {
                if (shards < CONFIG.FORGE.UPGRADE_COST) {
                    btn.classList.add('disabled');
                } else {
                    btn.classList.remove('disabled');
                }
            }
        });
    },

    showGameOver(stats) {
        const E = this.elements;
        if (E.endTitle) E.endTitle.textContent = 'SYSTEM BREACHED';
        if (E.endSubtitle) E.endSubtitle.textContent = 'THE NEXUS HAS FALLEN';
        this.displayStats(stats, false);
        this.showScreen('endMenu');
    },

    showVictory(stats) {
        const E = this.elements;
        if (E.endTitle) E.endTitle.textContent = 'SECTOR SECURED';
        if (E.endSubtitle) E.endSubtitle.textContent = 'ALL NEXUS THREATS NEUTRALIZED';
        this.displayStats(stats, true);
        this.showScreen('endMenu');
    },

    displayStats(stats, isVictory) {
        const E = this.elements;
        if (!E.endStats) return;

        const minutes = Math.floor(stats.time / 60);
        const seconds = Math.floor(stats.time % 60).toString().padStart(2, '0');
        const accPct = stats.totalShots > 0 ? Math.round((stats.totalHits / stats.totalShots) * 100) : 0;

        // Calculate Grade (S, A, B, C)
        let grade = 'C';
        let score = (stats.nexusHpPct || 0.5) * 0.4 + (accPct / 100) * 0.3 + (isVictory ? 0.3 : 0);
        if (score >= 0.85) grade = 'S';
        else if (score >= 0.70) grade = 'A';
        else if (score >= 0.50) grade = 'B';

        if (E.endGrade) {
            E.endGrade.textContent = grade;
            E.endGrade.className = `grade-badge grade-${grade.toLowerCase()}`;
        }

        E.endStats.innerHTML = `
            <div class="stat-row"><span>MISSION TIME:</span> <b>${minutes}:${seconds}</b></div>
            <div class="stat-row"><span>ENEMIES DESTROYED:</span> <b>${stats.kills}</b></div>
            <div class="stat-row"><span>WEAPON ACCURACY:</span> <b>${accPct}%</b> (${stats.totalHits}/${stats.totalShots})</div>
            <div class="stat-row"><span>SHARDS HARVESTED:</span> <b>${stats.shards}</b></div>
            <div class="stat-row"><span>SECTOR REACHED:</span> <b>LEVEL ${stats.level} / ${CONFIG.MAX_LEVELS}</b></div>
        `;
    }
};