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

    // Generate walls for a level
    generateWalls(seed, level) {
        const M = CONFIG.MAP;
        const R = this.createRNG(seed + level * 7919);

        for (let attempt = 0; attempt < M.MAX_GEN_ATTEMPTS; attempt++) {
            this.walls = [];
            const numWalls = M.MIN_WALLS + Math.floor(R() * (M.MAX_EXTRA_WALLS + 1));

            for (let i = 0; i < numWalls; i++) {
                this.walls.push({
                    x: M.WALL_X_MIN + R() * M.WALL_X_RANGE,
                    y: M.WALL_Y_MIN + R() * M.WALL_Y_RANGE,
                    w: M.WALL_WIDTH,
                    h: M.WALL_HEIGHT_MIN + R() * M.WALL_HEIGHT_RANGE
                });
            }

            // Verify path exists from left to right
            if (this.verifyReachability()) break;
        }

        return this.walls;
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
        // Skip RNG values used by wall generation (to match prototype)
        const numWalls = M.MIN_WALLS + Math.floor(R() * (M.MAX_EXTRA_WALLS + 1));
        for (let i = 0; i < numWalls * 4; i++) R();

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
            animPhase: Math.random() * Math.PI * 2
        };
    },

    // Create background canvas with grid
    createBackground() {
        const bg = document.createElement('canvas');
        bg.width = CONFIG.WIDTH;
        bg.height = CONFIG.HEIGHT;
        const g = bg.getContext('2d');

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
