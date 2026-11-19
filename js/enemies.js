// ===== RIFT BASTION — Enemies Management System =====

const Enemies = {
    list: [],

    init(bases, level, difficulty) {
        this.list = World.generateEnemies(bases, level, difficulty);
    },

    // Spawn a raid wave from the eastern border of the map
    spawnRaid(level, difficulty, nexus) {
        const count = CONFIG.RAID.BASE_COUNT + level * CONFIG.RAID.COUNT_PER_LEVEL;
        for (let i = 0; i < count; i++) {
            const y = 60 + Math.random() * (CONFIG.HEIGHT - 120);
            const type = (i % 3 === 0) ? 'brute' : 'skirm';
            const enemy = World.createEnemy(
                type,
                CONFIG.WIDTH - CONFIG.RAID.SPAWN_X_OFFSET,
                y,
                nexus.x,
                nexus.y,
                null,
                true
            );
            this.list.push(enemy);
        }

        if (typeof Effects !== 'undefined') {
            Effects.shake(0.35);
        }
        if (typeof GameAudio !== 'undefined') {
            GameAudio.play('raid_alarm');
        }
    },

    // Spawn a skirmisher from an active Barracks base
    spawnFromBarracks(base, difficulty) {
        const currentBarracksCount = this.list.filter(n => n.base === base && !n.dead).length;
        if (currentBarracksCount < 3) {
            const enemy = World.createEnemy(
                'skirm',
                base.x,
                base.y + 40,
                base.x,
                base.y,
                base,
                false
            );
            this.list.push(enemy);
            if (typeof Effects !== 'undefined') {
                Effects.emit(base.x, base.y + 40, 6, CONFIG.ENEMIES.skirm.color, 120, 0.4);
            }
        }
    },

    // Update all enemies
    update(dt, player, nexus, walls, difficulty, gameState) {
        for (let i = this.list.length - 1; i >= 0; i--) {
            const npc = this.list[i];

            if (npc.dead) {
                npc.deathTimer -= dt;
                if (npc.deathTimer <= 0) {
                    this.list.splice(i, 1);
                }
                continue;
            }

            AI.updateNpc(npc, dt, player, nexus, walls, this.list, difficulty, gameState);
        }
    },

    clear() {
        this.list = [];
    }
};
