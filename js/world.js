// ===== RIFT BASTION — World / Map Generation =====

const World = {
    walls: [],
    seed: 0,

    // Seeded RNG (same as prototype)
    createRNG(seed) {
        return () => {
            seed |= 0;
            seed = seed + 0x6D2B79F5 | 0;
            let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    },

    // Battle-City-inspired, deterministic tactical layouts per sector.
    // Coordinates are authored in world space; wall kinds affect collision and damage.
    generateWalls(seed, level) {
        const layouts = {
            1: [
                // Nexus guard: two offset bunker wings, leaving a clear eastern exit.
                [90, 210, 16, 120, 'steel'], [40, 210, 50, 16, 'steel'],
                [40, 314, 50, 16, 'steel'],
                [164, 174, 20, 50, 'brick'], [164, 316, 20, 50, 'brick'],
                // Open-field cover pockets.
                [330, 112, 24, 88, 'brick'], [430, 342, 24, 92, 'brick'],
                [585, 185, 24, 84, 'steel']
            ],
            2: [
                // Branching L-corridors and alternating cover lanes.
                [230, 80, 24, 150, 'brick'], [230, 206, 150, 24, 'brick'],
                [430, 286, 24, 170, 'steel'], [430, 286, 150, 24, 'brick'],
                [610, 90, 24, 130, 'brick'], [610, 196, 150, 24, 'brick'],
                [90, 170, 16, 62, 'steel'], [90, 310, 16, 62, 'steel']
            ],
            3: [
                // Chokepoints plus vertically moving steel barriers and laser gates.
                [205, 70, 24, 126, 'brick'], [205, 344, 24, 126, 'brick'],
                [360, 180, 24, 150, 'moving'], [520, 70, 24, 150, 'moving'],
                [675, 330, 24, 140, 'moving'], [785, 180, 18, 150, 'laser'],
                [90, 170, 16, 62, 'steel'], [90, 310, 16, 62, 'steel']
            ],
            4: [
                // Final bastion: staggered choke points, moving barriers, dual laser gates.
                [190, 70, 24, 140, 'brick'], [190, 330, 24, 140, 'brick'],
                [340, 150, 24, 240, 'moving'], [490, 70, 24, 145, 'moving'],
                [490, 325, 24, 145, 'moving'], [650, 170, 18, 180, 'laser'],
                [790, 75, 18, 150, 'laser'], [90, 170, 16, 62, 'steel'],
                [90, 310, 16, 62, 'steel']
            ]
        };
        const source = layouts[Math.max(1, Math.min(4, level))] || layouts[1];
        this.walls = source.map((item, i) => {
            const [x, y, w, h, kind] = item;
            const moving = kind === 'moving';
            const travel = 52 + (i % 3) * 18;
            return {
                x, y, w, h, kind,
                hp: kind === 'brick' ? 3 : Infinity,
                maxHp: kind === 'brick' ? 3 : Infinity,
                dead: false,
                isMoving: moving,
                baseY: y,
                minY: moving ? Math.max(24, y - travel) : y,
                maxY: moving ? Math.min(CONFIG.HEIGHT - h - 24, y + travel) : y,
                dir: i % 2 === 0 ? 1 : -1,
                speed: 48 + (i % 4) * 13,
                phase: i * 0.9
            };
        });
        return this.walls;
    },

    // Update moving walls for Level 3+
    updateWalls(walls, dt, level, player, enemies) {
        if (!walls || !walls.length || level < 3) return;

        for (let i = 0; i < walls.length; i++) {
            const w = walls[i];
            if (!w.isMoving) continue;

            w.y += w.dir * w.speed * dt;
            if (w.y <= w.minY) {
                w.y = w.minY;
                w.dir = 1;
            } else if (w.y >= w.maxY) {
                w.y = w.maxY;
                w.dir = -1;
            }
        }

        // Resolve collision if a wall moves into the player
        if (player && typeof player.x === 'number') {
            Collision.slideResolve(player, player.radius, walls);
            player.x = Math.max(player.radius + 2, Math.min(CONFIG.WIDTH - player.radius - 2, player.x));
            player.y = Math.max(player.radius + 2, Math.min(CONFIG.HEIGHT - player.radius - 2, player.y));
        }

        // Resolve collision for active enemies
        if (enemies && enemies.length) {
            for (let i = 0; i < enemies.length; i++) {
                const n = enemies[i];
                if (!n.dead) {
                    Collision.slideResolve(n, n.radius, walls);
                }
            }
        }
    },

    // Flood-fill to check left-to-right reachability
    verifyReachability() {
        const cw = 30, ch = 17;
        const seen = new Uint8Array(cw * ch);
        const queue = [[2, 8]];
        seen[8 * cw + 2] = 1;

        while (queue.length) {
            const [c, r] = queue.pop();
            if (c >= 24) return true;
            const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
            for (const [dc, dr] of dirs) {
                const a = c + dc, b = r + dr;
                if (a < 0 || b < 0 || a >= cw || b >= ch) continue;
                if (seen[b * cw + a]) continue;
                if (Collision.pointInWall(a * 32 + 16, b * 32 + 16, this.walls, 12)) continue;
                seen[b * cw + a] = 1;
                queue.push([a, b]);
            }
        }
        return false;
    },

    // Generate base positions
    generateBases(seed, level, difficulty) {
        const M = CONFIG.MAP;
        const R = this.createRNG(seed + level * 7919);

        const baseTypes = ['O', 'B', 'G', 'O'].slice(0, Math.min(4, level));
        const bases = [];

        for (const type of baseTypes) {
            let pos, attempts = 0;
            do {
                pos = {
                    x: M.BASE_SPAWN_X_MIN + R() * M.BASE_SPAWN_X_RANGE,
                    y: M.BASE_SPAWN_Y_MIN + R() * M.BASE_SPAWN_Y_RANGE
                };
                attempts++;
            } while (
                attempts < M.BASE_PLACEMENT_ATTEMPTS &&
                (bases.some(b => Collision.distance(b, pos) < M.BASE_MIN_DISTANCE) ||
                 Collision.pointInWall(pos.x, pos.y, this.walls, M.BASE_COLLISION_RADIUS))
            );

            const bt = CONFIG.BASES[type];
            bases.push({
                type: type,
                x: pos.x,
                y: pos.y,
                hp: bt.hp,
                maxHp: bt.hp,
                color: bt.color,
                name: bt.name,
                size: bt.size,
                dead: false,
                spawnTimer: type === 'B' ? bt.spawnInterval : 0,
                pulsePhase: Math.random() * Math.PI * 2
            });
        }

        return bases;
    },

    // Generate initial enemies for bases
    generateEnemies(bases, level, difficulty) {
        const npcs = [];

        for (const base of bases) {
            // Each base gets a guard
            npcs.push(this.createEnemy('guard', base.x - 50, base.y, base.x, base.y, base, false));

            // Barracks gets a skirmisher
            if (base.type === 'B') {
                npcs.push(this.createEnemy('skirm', base.x, base.y + 50, base.x, base.y, base, false));
            }

            // Level 3+ outposts get snipers
            if (level >= 3 && base.type === 'O') {
                npcs.push(this.createEnemy('sniper', base.x + 60, base.y - 40, base.x + 60, base.y - 40, base, false));
            }
        }

        return npcs;
    },

    // Create an enemy NPC
    createEnemy(type, x, y, anchorX, anchorY, base, isRaid) {
        const T = CONFIG.ENEMIES[type];
        const diff = Game ? Game.difficulty : CONFIG.DIFFICULTIES.Normal;
        return {
            type: type,
            config: T,
            x: x,
            y: y,
            hp: T.hp * diff.hpMult,
            maxHp: T.hp * diff.hpMult,
            radius: T.radius,
            state: isRaid ? 'RAID' : 'PATROL',
            stateTimer: 0,
            seenTimer: 9,
            base: base,
            anchorX: anchorX,
            anchorY: anchorY,
            patrolTarget: { x: x, y: y },
            cooldown: Math.random(),
            telegraphTimer: 0,
            alarm: false,
            leash: isRaid ? CONFIG.AI.LEASH_RAID : CONFIG.AI.LEASH_DISTANCE,
            strafeDir: Math.random() < 0.5 ? 1 : -1,
            isRaid: isRaid,
            dead: false,
            hitFlash: 0,
            deathTimer: 0,
            animPhase: Math.random() * Math.PI * 2,
            animTimer: Math.random() * 4
        };
    },

    // Create background canvas with grid
    createBackground() {
        const bg = document.createElement('canvas');
        bg.width = CONFIG.WIDTH;
        bg.height = CONFIG.HEIGHT;
        const g = bg.getContext('2d');
        if (!g) {
            console.warn('[Canvas] Offscreen 2D context unavailable; using an empty background.');
            return bg;
        }

        // Dark background
        g.fillStyle = CONFIG.COLORS.BG_DARK;
        g.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

        // Grid lines
        g.strokeStyle = CONFIG.COLORS.BG_GRID;
        g.lineWidth = 1;
        for (let x = 0; x <= CONFIG.WIDTH; x += 32) {
            g.beginPath();
            g.moveTo(x, 0);
            g.lineTo(x, CONFIG.HEIGHT);
            g.stroke();
        }
        for (let y = 0; y <= CONFIG.HEIGHT; y += 32) {
            g.beginPath();
            g.moveTo(0, y);
            g.lineTo(CONFIG.WIDTH, y);
            g.stroke();
        }

        // Subtle accent grid every 4 cells
        g.strokeStyle = CONFIG.COLORS.GRID_ACCENT;
        g.lineWidth = 1;
        for (let x = 0; x <= CONFIG.WIDTH; x += 128) {
            g.beginPath();
            g.moveTo(x, 0);
            g.lineTo(x, CONFIG.HEIGHT);
            g.stroke();
        }
        for (let y = 0; y <= CONFIG.HEIGHT; y += 128) {
            g.beginPath();
            g.moveTo(0, y);
            g.lineTo(CONFIG.WIDTH, y);
            g.stroke();
        }

        // Vignette
        const vignette = g.createRadialGradient(
            CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2, CONFIG.HEIGHT * 0.35,
            CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2, CONFIG.HEIGHT * 1.0
        );
        vignette.addColorStop(0, 'rgba(0,0,0,0)');
        vignette.addColorStop(1, 'rgba(0,0,0,0.7)');
        g.fillStyle = vignette;
        g.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

        return bg;
    }
};
