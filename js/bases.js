// ===== RIFT BASTION — Bases & Nexus System =====

const Bases = {
    nexus: {
        x: CONFIG.NEXUS.X,
        y: CONFIG.NEXUS.Y,
        radius: CONFIG.NEXUS.RADIUS,
        hp: CONFIG.NEXUS.BASE_HP,
        maxHp: CONFIG.NEXUS.BASE_HP,
        shieldPulse: 0
    },
    list: [],

    init(seed, level, difficulty, upgrades = { hp: 0, cool: 0, nx: 0, st: 0 }) {
        // Initialize Nexus
        const maxNexusHp = CONFIG.NEXUS.BASE_HP + (upgrades.nx || 0) * CONFIG.NEXUS.HP_PER_UPGRADE;
        this.nexus.x = CONFIG.NEXUS.X;
        this.nexus.y = CONFIG.HEIGHT / 2;
        this.nexus.radius = CONFIG.NEXUS.RADIUS;
        this.nexus.hp = maxNexusHp;
        this.nexus.maxHp = maxNexusHp;
        this.nexus.shieldPulse = 0;

        // Generate enemy bases
        this.list = World.generateBases(seed, level, difficulty);
    },

    // Check if an enemy base is protected by a nearby active Generator
    isShielded(base) {
        if (base.type === 'G') return false;
        const shieldRadius = CONFIG.BASES.G.shieldRadius;
        return this.list.some(other =>
            other.type === 'G' && !other.dead &&
            Collision.distance(other, base) < shieldRadius
        );
    },

    // Update bases
    update(dt, spawnRateMultiplier, enemiesSystem, difficulty) {
        // Update Nexus animation
        this.nexus.shieldPulse = (this.nexus.shieldPulse + dt * 2) % (Math.PI * 2);

        // Update enemy bases
        for (let i = this.list.length - 1; i >= 0; i--) {
            const base = this.list[i];
            base.pulsePhase = (base.pulsePhase + dt * 1.5) % (Math.PI * 2);

            // Barracks spawning logic
            if (base.type === 'B' && !base.dead) {
                base.spawnTimer -= dt;
                if (base.spawnTimer <= 0) {
                    enemiesSystem.spawnFromBarracks(base, difficulty);
                    base.spawnTimer = CONFIG.BASES.B.spawnInterval * spawnRateMultiplier;
                }
            }

            if (base.dead) {
                this.list.splice(i, 1);
            }
        }
    },

    clear() {
        this.list = [];
    }
};
