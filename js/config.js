// ===== RIFT BASTION — Configuration =====
// All balancing parameters and game constants in one place

const CONFIG = {
    // Canvas
    WIDTH: 960,
    HEIGHT: 540,
    TIMESTEP: 1 / 60,
    MAX_LEVELS: 4,

    // Player
    PLAYER: {
        RADIUS: 10,
        SPEED: 190,
        BASE_HP: 100,
        HP_PER_UPGRADE: 25,
        DASH_DURATION: 0.12,
        DASH_SPEED: 1170,
        DASH_INVULN: 0.18,
        DASH_STAMINA_COST: 35,
        STAMINA_MAX: 100,
        STAMINA_REGEN: 18,
        STAMINA_REGEN_PER_UPGRADE: 6,
        HEAT_MAX: 100,
        OVERHEAT_LOCKOUT: 1.6,
        HEAT_COOL_RATE: 35,
        HEAT_COOL_PER_UPGRADE: 8,
        OVERCLOCK_DURATION: 6,
        RESPAWN_COST: 20,
        INVULN_ON_RESPAWN: 2
    },

    // Nexus
    NEXUS: {
        X: 56,
        Y: 270,  // H/2
        RADIUS: 27,  // Tuned to be slightly larger than enemy bases (r=24 / size=48)
        BASE_HP: 300,
        HP_PER_UPGRADE: 80,
        ENEMY_BULLET_REDUCTION: 0.5
    },

    // Weapons
    WEAPONS: [
        { name: 'Pulse Blaster', rate: 6, damage: 10, heat: 6, count: 1, spread: 0.04, speed: 620, life: 1.2, color: '#67e8f9', pierce: 1 },
        { name: 'Scatter Burst', rate: 1.6, damage: 6, heat: 22, count: 5, spread: 0.4, speed: 520, life: 0.45, color: '#a78bfa', pierce: 1 },
        { name: 'Rail Lancer', rate: 0.8, damage: 45, heat: 35, count: 1, spread: 0, speed: 950, life: 1.2, color: '#f59e0b', pierce: 2 }
    ],

    // Enemy Types
    ENEMIES: {
        guard: {
            hp: 60, speed: 75, stopDist: 230, senseRange: 280,
            fireRate: 1.1, damage: 8, color: '#f59e0b', radius: 11,
            bulletSpeed: 260, name: 'Guard'
        },
        skirm: {
            hp: 40, speed: 150, stopDist: 180, senseRange: 320,
            fireRate: 0.8, damage: 6, color: '#f472b6', radius: 9,
            bulletSpeed: 260, name: 'Skirmisher'
        },
        sniper: {
            hp: 35, speed: 0, stopDist: 440, senseRange: 500,
            fireRate: 2, damage: 24, color: '#a78bfa', radius: 10,
            bulletSpeed: 700, name: 'Sniper'
        },
        brute: {
            hp: 180, speed: 62, stopDist: 30, senseRange: 260,
            fireRate: 0, damage: 0, color: '#ef4444', radius: 16,
            meleeDPS: 25, name: 'Brute'
        }
    },

    // Bases
    BASES: {
        O: { hp: 300, color: '#f59e0b', name: 'Outpost', size: 48 },
        B: { hp: 420, color: '#ef4444', name: 'Barracks', size: 48, spawnInterval: 14 },
        G: { hp: 360, color: '#22d3ee', name: 'Generator', size: 48, shieldRadius: 260, shieldReduction: 0.3 }
    },

    // Difficulty Presets
    DIFFICULTIES: {
        Easy: { damageMult: 0.7, hpMult: 0.8, aggroMult: 0.85, raidInterval: 55, maxBullets: 60 },
        Normal: { damageMult: 1, hpMult: 1, aggroMult: 1, raidInterval: 45, maxBullets: 90 },
        Hard: { damageMult: 1.25, hpMult: 1.3, aggroMult: 1.15, raidInterval: 35, maxBullets: 120 },
        Insane: { damageMult: 1.6, hpMult: 1.7, aggroMult: 1.3, raidInterval: 28, maxBullets: 160 }
    },

    // Shard & Forge
    FORGE: {
        UPGRADE_COST: 15,
        DROP_FROM_ENEMY: { min: 3, max: 5 },
        DROP_FROM_BASE: 12,
        MAGNET_RANGE: 70,
        MAGNET_SPEED: 300,
        PICKUP_RANGE: 14
    },

    // AI
    AI: {
        ALARM_RADIUS: 220,
        ALERT_REACTION_TIME: 0.4,
        ALERT_TIMEOUT: 3,
        LEASH_DISTANCE: 260,
        LEASH_RAID: 700,
        SEPARATION_RANGE: 26,
        SEPARATION_FORCE: 40,
        SNIPER_TELEGRAPH_TIME: 0.8,
        PATROL_WANDER_RADIUS: 90,
        PATROL_SPEED_MULT: 0.4,
        ATTACK_STRAFE_MULT: 0.7,
        RETREAT_SPEED_MULT: 1.1,
        RETREAT_HEAL_RATE: 0.05,
        LOW_HP_THRESHOLD: 0.25
    },

    // Raid
    RAID: {
        BASE_COUNT: 2,
        COUNT_PER_LEVEL: 1,
        NEXUS_ATTACK_DPS: 18,
        SPAWN_X_OFFSET: 20
    },

    // Director
    DIRECTOR: {
        EVAL_INTERVAL: 10,
        HIGH_PERF_THRESHOLD: 0.6,
        LOW_PERF_THRESHOLD: 0.35,
        SPAWN_RATE_MIN: 0.7,
        SPAWN_RATE_MAX: 1.3,
        RATE_DECREASE: 0.9,
        RATE_INCREASE: 1.1
    },

    // Visual Effects
    PARTICLES: {
        POOL_SIZE: 600,
        TRAIL_MAX_POINTS: 12
    },

    // Map Generation
    MAP: {
        GRID_SIZE: 32,
        MIN_WALLS: 3,
        MAX_EXTRA_WALLS: 4,
        MAX_GEN_ATTEMPTS: 60,
        BASE_MIN_DISTANCE: 220,
        BASE_PLACEMENT_ATTEMPTS: 300,
        BASE_COLLISION_RADIUS: 40,
        BASE_SPAWN_X_MIN: 600,
        BASE_SPAWN_X_RANGE: 300,
        BASE_SPAWN_Y_MIN: 60,
        BASE_SPAWN_Y_RANGE: 420,
        WALL_X_MIN: 200,
        WALL_X_RANGE: 340,
        WALL_Y_MIN: 30,
        WALL_Y_RANGE: 400,
        WALL_WIDTH: 22,
        WALL_HEIGHT_MIN: 70,
        WALL_HEIGHT_RANGE: 60
    },

    // Colors
    COLORS: {
        BG_DARK: '#0a0e1a',
        BG_GRID: 'rgba(100, 140, 200, 0.08)',
        GRID_ACCENT: 'rgba(34, 211, 238, 0.04)',
        NEXUS: '#0e7490',
        NEXUS_GLOW: '#67e8f9',
        PLAYER: '#e0f2fe',
        PLAYER_AIM: '#67e8f9',
        WALL: '#1e293b',
        WALL_BORDER: '#475569',
        HUD_BG: 'rgba(10, 14, 26, 0.85)',
        HP_GREEN: '#4ade80',
        NEXUS_CYAN: '#22d3ee',
        HEAT_ORANGE: '#fb923c',
        HEAT_RED: '#ef4444',
        STAMINA_PURPLE: '#a78bfa',
        SHARD: '#fde047',
        DAMAGE_TEXT: '#ff6b6b',
        HEAL_TEXT: '#4ade80',
        TEXT_PRIMARY: '#e8edf7',
        TEXT_SECONDARY: '#94a3b8',
        SHIELD_GLOW: 'rgba(34, 211, 238, 0.6)',
        MENU_BG: '#0a0e1a',
        ACCENT_CYAN: '#22d3ee',
        ACCENT_BLUE: '#3b82f6',
        BUTTON_BG: 'rgba(30, 41, 59, 0.8)',
        BUTTON_HOVER: 'rgba(51, 65, 85, 0.9)',
        BUTTON_BORDER: '#475569'
    },

    // Audio
    AUDIO: {
        MASTER_VOLUME: 0.5,
        SFX_VOLUME: 0.7,
        MUSIC_VOLUME: 0.3
    }
};
