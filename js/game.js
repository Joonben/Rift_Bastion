// ===== RIFT BASTION — Core Game Engine & Director =====

const Game = {
    state: 'MENU', // 'MENU' | 'PLAYING' | 'PAUSED' | 'FORGE' | 'GAMEOVER' | 'VICTORY'
    level: 1,
    seed: 0,
    difficultyName: 'Normal',
    difficulty: CONFIG.DIFFICULTIES.Normal,

    shards: 0,
    kills: 0,
    time: 0,
    totalTime: 0,
    raidTimer: 45,
    directorTimer: 10,
    spawnRateMultiplier: 1.0,

    upgrades: { hp: 0, cool: 0, nx: 0, st: 0 },
    respawnsLeft: 1,

    // Statistics for Director and End Screen
    shots: 0,
    hits: 0,
    totalShots: 0,
    totalHits: 0,
    damageIn: 0,
    recentKills: 0,
    performance: 0.5,

    forgeDelayTimer: 0,
    debug: false,
    shardPickups: [],
    walls: [],

    init(canvas) {
        this.canvas = canvas;
        this.seed = Math.floor(Math.random() * 1000000);
        this.walls = [];

        // Initialize sub-systems
        Effects.init();
        Renderer.init(canvas);
        Input.init(canvas);
        UI.init();

        this.returnToTitle();
    },

    returnToTitle() {
        this.state = 'MENU';
        UI.showScreen('mainMenu');
        Weapons.clear();
        Enemies.clear();
        Bases.clear();
        this.shardPickups = [];
        this.walls = [];
    },

    startNewGame(diffName = 'Normal') {
        this.difficultyName = diffName;
        this.difficulty = CONFIG.DIFFICULTIES[diffName] || CONFIG.DIFFICULTIES.Normal;
        this.level = 1;
        this.seed = Math.floor(Math.random() * 1000000);
        this.shards = 0;
        this.kills = 0;
        this.totalTime = 0;
        this.totalShots = 0;
        this.totalHits = 0;
        this.respawnsLeft = 1;
        this.upgrades = { hp: 0, cool: 0, nx: 0, st: 0 };

        this.startLevel(this.level);
    },

    startLevel(lvl) {
        this.level = lvl;
        this.time = 0;
        this.raidTimer = this.difficulty.raidInterval;
        this.directorTimer = CONFIG.DIRECTOR.EVAL_INTERVAL;
        this.spawnRateMultiplier = 1.0;
        this.shots = 0;
        this.hits = 0;
        this.damageIn = 0;
        this.recentKills = 0;
        this.forgeDelayTimer = 0;
        this.shardPickups = [];

        // Clear battlefield
        Weapons.clear();
        Effects.init();

        // 0. Refresh background & wall textures for this sector
        if (typeof Renderer !== 'undefined' && Renderer.setLevel) {
            Renderer.setLevel(lvl);
        }

        // 1. Generate Walls
        this.walls = World.generateWalls(this.seed, this.level);

        // 2. Generate Bases & Nexus
        Bases.init(this.seed, this.level, this.difficulty, this.upgrades);

        // 3. Generate Enemies
        Enemies.init(Bases.list, this.level, this.difficulty);

        // 4. Initialize Player
        Player.init(this.upgrades);

        this.state = 'PLAYING';
        UI.showScreen(null); // Show HUD & Game
    },

    togglePause() {
        if (this.state === 'PLAYING') {
            this.state = 'PAUSED';
            UI.showScreen('pauseMenu');
        } else if (this.state === 'PAUSED') {
            this.state = 'PLAYING';
            UI.showScreen(null);
        }
    },

    buyUpgrade(type) {
        const cost = CONFIG.FORGE.UPGRADE_COST;
        if (this.shards >= cost) {
            this.shards -= cost;
            this.upgrades[type] = (this.upgrades[type] || 0) + 1;

            if (type === 'hp') {
                Player.maxHp += CONFIG.PLAYER.HP_PER_UPGRADE;
                Player.hp = Player.maxHp;
            } else if (type === 'nx') {
                Bases.nexus.maxHp += CONFIG.NEXUS.HP_PER_UPGRADE;
                Bases.nexus.hp = Bases.nexus.maxHp;
            }

            if (typeof GameAudio !== 'undefined') GameAudio.play('forge_upgrade');
            UI.updateForge(this.shards, this.upgrades);
        }
    },

    proceedToNextLevel() {
        if (this.level < CONFIG.MAX_LEVELS) {
            this.startLevel(this.level + 1);
        } else {
            this.triggerVictory();
        }
    },

    triggerGameOver() {
        this.state = 'GAMEOVER';
        if (typeof GameAudio !== 'undefined') {
            GameAudio.stopMusic();
            GameAudio.play('game_over');
        }
        UI.showGameOver({
            time: this.totalTime,
            kills: this.kills,
            totalShots: this.totalShots,
            totalHits: this.totalHits,
            shards: this.shards,
            level: this.level,
            nexusHpPct: Bases.nexus.hp / Bases.nexus.maxHp
        });
    },

    triggerVictory() {
        this.state = 'VICTORY';
        if (typeof GameAudio !== 'undefined') {
            GameAudio.stopMusic();
            GameAudio.play('victory');
        }
        UI.showVictory({
            time: this.totalTime,
            kills: this.kills,
            totalShots: this.totalShots,
            totalHits: this.totalHits,
            shards: this.shards,
            level: this.level,
            nexusHpPct: Bases.nexus.hp / Bases.nexus.maxHp
        });
    },

    // Fixed timestep update loop
    update(dt) {
        // Global hotkeys check
        if (Input.isPausePressed()) {
            this.togglePause();
            return;
        }

        if (Input.isDebugPressed()) {
            this.debug = !this.debug;
        }

        if (this.state !== 'PLAYING') return;

        this.time += dt;
        this.totalTime += dt;

        // --- 1. Handle Player Input ---
        const moveVector = Input.getMovementVector();
        const inputState = {
            move: moveVector,
            mouse: Input.mouse
        };

        // Weapon switch
        const switchReq = Input.getWeaponSwitch();
        if (switchReq > 0) {
            Player.switchWeapon(switchReq - 1);
            UI.updateActiveWeapon(Player.currentWeapon);
        }

        // Dash trigger
        if (Input.isDashPressed()) {
            Player.tryDash(moveVector);
        }

        // Firing weapon
        if (Input.isShootHeld()) {
            const didFire = Weapons.fire(Player, Input.mouse.x, Input.mouse.y, Player.currentWeapon);
            if (didFire) {
                this.shots++;
                this.totalShots++;
            }
        }

        // --- 1.5 Update Moving Obstacle Walls (Level 3+) ---
        if (this.walls && this.walls.length && typeof World.updateWalls === 'function') {
            World.updateWalls(this.walls, dt, this.level, Player, Enemies.list);
        }

        // --- 2. Update Entities ---
        Player.update(dt, this.walls, this.upgrades, inputState);

        const gameStateRef = {
            npcs: Enemies.list,
            shards: this.shards,
            kills: this.kills,
            recentKills: this.recentKills,
            damageIn: this.damageIn,
            hits: this.hits,
            totalHits: this.totalHits,
            shardPickups: this.shardPickups
        };

        Weapons.update(dt, this.walls, Enemies.list, Bases.list, Player, Bases.nexus, gameStateRef);
        this.kills = gameStateRef.kills;
        this.recentKills = gameStateRef.recentKills;
        this.damageIn = gameStateRef.damageIn;
        this.hits = gameStateRef.hits;
        this.totalHits = gameStateRef.totalHits;

        Enemies.update(dt, Player, Bases.nexus, this.walls, this.difficulty, gameStateRef);
        Bases.update(dt, this.spawnRateMultiplier, Enemies, this.difficulty);

        // --- 3. Shard Magnet & Harvest ---
        const magRange = CONFIG.FORGE.MAGNET_RANGE;
        const magSpeed = CONFIG.FORGE.MAGNET_SPEED;
        const pickRange = CONFIG.FORGE.PICKUP_RANGE;

        for (let i = this.shardPickups.length - 1; i >= 0; i--) {
            const s = this.shardPickups[i];
            const d = Collision.distance(s, Player);

            if (d < magRange) {
                s.x += ((Player.x - s.x) / d) * magSpeed * dt;
                s.y += ((Player.y - s.y) / d) * magSpeed * dt;
            }

            if (d < pickRange) {
                this.shards++;
                if (typeof GameAudio !== 'undefined') GameAudio.play('shard_pickup');
                Effects.emitShardSparkle(s.x, s.y);
                this.shardPickups.splice(i, 1);
            }
        }

        // --- 4. Visual Effects Update ---
        Effects.update(dt);

        // --- 5. Raid Spawning Phase ---
        if (Bases.list.length > 0) {
            this.raidTimer -= dt;
            if (this.raidTimer <= 0) {
                Enemies.spawnRaid(this.level, this.difficulty, Bases.nexus);
                // Next raid delay scales slightly down over time
                const timeFactor = Math.max(0.6, 1 - this.time / 400);
                this.raidTimer = this.difficulty.raidInterval * timeFactor;
            }
        }

        // --- 6. Adaptive Difficulty Director ---
        this.directorTimer -= dt;
        if (this.directorTimer <= 0) {
            this.directorTimer = CONFIG.DIRECTOR.EVAL_INTERVAL;
            const accuracy = this.shots > 0 ? Math.min(1, this.hits / this.shots) : 0.5;
            const healthFactor = 1 - Math.max(0, Math.min(1, this.damageIn / Player.maxHp));
            const killFactor = Math.min(1, this.recentKills / 5);

            this.performance = accuracy * 0.4 + healthFactor * 0.4 + killFactor * 0.2;

            if (this.performance > CONFIG.DIRECTOR.HIGH_PERF_THRESHOLD) {
                this.spawnRateMultiplier = Math.max(
                    CONFIG.DIRECTOR.SPAWN_RATE_MIN,
                    this.spawnRateMultiplier * CONFIG.DIRECTOR.RATE_DECREASE
                );
            } else if (this.performance < CONFIG.DIRECTOR.LOW_PERF_THRESHOLD) {
                this.spawnRateMultiplier = Math.min(
                    CONFIG.DIRECTOR.SPAWN_RATE_MAX,
                    this.spawnRateMultiplier * CONFIG.DIRECTOR.RATE_INCREASE
                );
            }

            // Reset sampling counters
            this.shots = 0;
            this.hits = 0;
            this.damageIn = 0;
            this.recentKills = 0;
        }

        // --- 7. Win & Loss Conditions ---
        // Player Death check
        if (Player.hp <= 0) {
            if (this.respawnsLeft > 0 && this.shards >= CONFIG.PLAYER.RESPAWN_COST) {
                this.shards -= CONFIG.PLAYER.RESPAWN_COST;
                this.respawnsLeft--;
                Player.respawn();
                Effects.emitShieldBreak(Player.x, Player.y);
                Effects.addFloatingText(Player.x, Player.y - 20, 'REVIVED (-20 SHARDS)', '#67e8f9', 14);
            } else {
                this.triggerGameOver();
                return;
            }
        }

        // Nexus Breach check
        if (Bases.nexus.hp <= 0) {
            this.triggerGameOver();
            return;
        }

        // Sector Cleared check (all bases eliminated)
        if (Bases.list.length === 0) {
            if (this.forgeDelayTimer === 0) {
                this.forgeDelayTimer = 1.2;
            } else {
                this.forgeDelayTimer -= dt;
                if (this.forgeDelayTimer <= 0) {
                    if (this.level >= CONFIG.MAX_LEVELS) {
                        this.triggerVictory();
                    } else {
                        this.state = 'FORGE';
                        Weapons.clear();
                        Enemies.clear();
                        UI.updateForge(this.shards, this.upgrades);
                        UI.showScreen('forgeMenu');
                    }
                }
            }
        }

        // --- 8. Update HUD ---
        UI.updateHUD(Player, Bases.nexus, {
            level: this.level,
            time: this.time,
            shards: this.shards,
            kills: this.kills,
            raidTimer: this.raidTimer
        });
    },

    // Render loop
    render(dt) {
        Renderer.render({
            player: Player,
            walls: this.walls,
            shardPickups: this.shardPickups,
            debug: this.debug
        }, dt);
    }
};
