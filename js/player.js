// ===== RIFT BASTION — Player Entity System =====

const Player = {
    // Current player state
    x: 130,
    y: 340,
    vx: 0,
    vy: 0,
    radius: 10,
    angle: 0,

    maxHp: 100,
    hp: 100,
    stamina: 100,
    maxStamina: 100,

    heat: 0,
    overheat: 0,
    cooldown: 0,
    overclockTimer: 0,

    dashTimer: 0,
    dashVx: 0,
    dashVy: 0,
    invulnerable: 0,

    currentWeapon: 0,
    firing: false,
    moving: false,

    // Visual & animation states
    animTimer: 0,
    hitFlash: 0,
    muzzleFlash: 0,

    // Initialize or reset player
    init(upgrades = { hp: 0, cool: 0, nx: 0, st: 0 }) {
        this.maxHp = CONFIG.PLAYER.BASE_HP + (upgrades.hp || 0) * CONFIG.PLAYER.HP_PER_UPGRADE;
        this.hp = this.maxHp;
        this.stamina = CONFIG.PLAYER.STAMINA_MAX;
        this.maxStamina = CONFIG.PLAYER.STAMINA_MAX;

        this.x = 130;
        this.y = CONFIG.HEIGHT / 2 + 70;
        this.vx = 0;
        this.vy = 0;
        this.angle = 0;

        this.heat = 0;
        this.overheat = 0;
        this.cooldown = 0;
        this.overclockTimer = 0;

        this.dashTimer = 0;
        this.dashVx = 0;
        this.dashVy = 0;
        this.invulnerable = 0;

        this.currentWeapon = 0;
        this.firing = false;
        this.moving = false;

        this.animTimer = 0;
        this.hitFlash = 0;
        this.muzzleFlash = 0;
    },

    // Respawn player
    respawn() {
        this.hp = this.maxHp;
        this.x = 130;
        this.y = CONFIG.HEIGHT / 2 + 70;
        this.vx = 0;
        this.vy = 0;
        this.invulnerable = CONFIG.PLAYER.INVULN_ON_RESPAWN;
        this.heat = 0;
        this.overheat = 0;
        this.stamina = this.maxStamina;
    },

    // Dash attempt
    tryDash(inputMove) {
        if (this.stamina < CONFIG.PLAYER.DASH_STAMINA_COST || this.dashTimer > 0) return false;

        let angle;
        if (inputMove && (inputMove.x !== 0 || inputMove.y !== 0)) {
            angle = Math.atan2(inputMove.y, inputMove.x);
        } else {
            angle = this.angle;
        }

        const dashSpeed = CONFIG.PLAYER.DASH_SPEED;
        this.dashVx = Math.cos(angle) * dashSpeed;
        this.dashVy = Math.sin(angle) * dashSpeed;
        this.dashTimer = CONFIG.PLAYER.DASH_DURATION;
        this.invulnerable = CONFIG.PLAYER.DASH_INVULN;
        this.stamina -= CONFIG.PLAYER.DASH_STAMINA_COST;

        // Visual and sound
        if (typeof Effects !== 'undefined') {
            Effects.emitDash(this.x, this.y, angle);
        }
        if (typeof GameAudio !== 'undefined') {
            GameAudio.play('dash');
        }

        return true;
    },

    // Select weapon (0, 1, 2)
    switchWeapon(index) {
        if (index >= 0 && index < CONFIG.WEAPONS.length) {
            this.currentWeapon = index;
            if (typeof GameAudio !== 'undefined') {
                GameAudio.play('ui_hover');
            }
        }
    },

    // Update player per frame
    update(dt, walls, upgrades, inputState) {
        // Decrement timers
        if (this.invulnerable > 0) this.invulnerable = Math.max(0, this.invulnerable - dt);
        if (this.cooldown > 0) this.cooldown = Math.max(0, this.cooldown - dt);
        if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
        if (this.muzzleFlash > 0) this.muzzleFlash = Math.max(0, this.muzzleFlash - dt);
        if (this.overclockTimer > 0) this.overclockTimer = Math.max(0, this.overclockTimer - dt);

        // Aim angle toward mouse
        if (inputState && inputState.mouse) {
            this.angle = Math.atan2(inputState.mouse.y - this.y, inputState.mouse.x - this.x);
        }

        // Movement handling
        const moveVec = inputState ? inputState.move : { x: 0, y: 0 };
        this.moving = moveVec.x !== 0 || moveVec.y !== 0;

        if (this.dashTimer > 0) {
            this.dashTimer -= dt;
            this.vx = this.dashVx;
            this.vy = this.dashVy;
            if (typeof Effects !== 'undefined' && Math.random() < 0.6) {
                Effects.emit(this.x, this.y, 1, CONFIG.COLORS.NEXUS_CYAN, 40, 0.2);
            }
        } else {
            const k = Math.min(1, 10 * dt);
            const targetVx = moveVec.x * CONFIG.PLAYER.SPEED;
            const targetVy = moveVec.y * CONFIG.PLAYER.SPEED;
            this.vx += (targetVx - this.vx) * k;
            this.vy += (targetVy - this.vy) * k;
        }

        // Update position & wall collision
        this.x += this.vx * dt;
        this.y += this.vy * dt;
        Collision.slideResolve(this, this.radius, walls);
        this.x = Math.max(this.radius + 2, Math.min(CONFIG.WIDTH - this.radius - 2, this.x));
        this.y = Math.max(this.radius + 2, Math.min(CONFIG.HEIGHT - this.radius - 2, this.y));

        // Animation counter
        if (this.moving) {
            this.animTimer += dt * 10;
        }

        // Stamina regeneration
        const staminaRegen = CONFIG.PLAYER.STAMINA_REGEN + (upgrades.st || 0) * CONFIG.PLAYER.STAMINA_REGEN_PER_UPGRADE;
        this.stamina = Math.min(this.maxStamina, this.stamina + staminaRegen * dt);

        // Heat & cooling
        if (this.overheat > 0) {
            this.overheat -= dt;
            if (this.overheat <= 0) {
                this.heat = 0;
            }
        } else if (!this.firing) {
            const coolRate = CONFIG.PLAYER.HEAT_COOL_RATE + (upgrades.cool || 0) * CONFIG.PLAYER.HEAT_COOL_PER_UPGRADE;
            this.heat = Math.max(0, this.heat - coolRate * dt);
        }

        this.firing = false;
    }
};
