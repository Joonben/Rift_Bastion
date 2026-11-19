// ===== RIFT BASTION — Visual Effects System =====
// Manages particles, floating text, and screen shake with zero-allocation pooling

const Effects = {
    particles: [],
    floatingTexts: [],
    screenShake: { intensity: 0, duration: 0 },

    // -------------------------------------------------------
    //  Initialization — pre-allocate the entire particle pool
    // -------------------------------------------------------
    init() {
        const poolSize = CONFIG.PARTICLES.POOL_SIZE; // 600
        this.particles.length = 0;
        for (let i = 0; i < poolSize; i++) {
            this.particles.push({
                active: false,
                x: 0,
                y: 0,
                vx: 0,
                vy: 0,
                life: 0,
                maxLife: 0,
                color: '#ffffff',
                size: 2,
                type: 'circle' // 'circle' | 'square' | 'spark' | 'ring'
            });
        }
        this.floatingTexts.length = 0;
        this.screenShake.intensity = 0;
        this.screenShake.duration = 0;
    },

    // -------------------------------------------------------
    //  Update — tick every active particle & floating text
    // -------------------------------------------------------
    update(dt) {
        // --- Particles ---
        const friction = 0.96;
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            if (!p.active) continue;

            p.life -= dt;
            if (p.life <= 0) {
                p.active = false;
                continue;
            }

            p.vx *= friction;
            p.vy *= friction;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
        }

        // --- Floating Texts ---
        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.life -= dt;
            if (ft.life <= 0) {
                this.floatingTexts.splice(i, 1);
                continue;
            }
            ft.y += ft.vy * dt;
        }

        // --- Screen Shake ---
        if (this.screenShake.duration > 0) {
            this.screenShake.duration -= dt;
            this.screenShake.intensity *= 0.9;
            if (this.screenShake.duration <= 0) {
                this.screenShake.intensity = 0;
                this.screenShake.duration = 0;
            }
        }
    },

    // -------------------------------------------------------
    //  Acquire a particle from the pool (no allocation)
    // -------------------------------------------------------
    _acquire() {
        for (let i = 0; i < this.particles.length; i++) {
            if (!this.particles[i].active) return this.particles[i];
        }
        return null; // pool exhausted — silently drop
    },

    // -------------------------------------------------------
    //  Generic emitter
    // -------------------------------------------------------
    emit(x, y, count, color, speed, life) {
        for (let i = 0; i < count; i++) {
            const p = this._acquire();
            if (!p) return;

            const angle = Math.random() * Math.PI * 2;
            const spd = speed * (0.3 + Math.random() * 0.7);

            p.active = true;
            p.x = x;
            p.y = y;
            p.vx = Math.cos(angle) * spd;
            p.vy = Math.sin(angle) * spd;
            p.life = life * (0.5 + Math.random() * 0.5);
            p.maxLife = p.life;
            p.color = color;
            p.size = 1.5 + Math.random() * 2;
            p.type = 'circle';
        }
    },

    // -------------------------------------------------------
    //  Explosion burst (small / medium / large)
    // -------------------------------------------------------
    emitExplosion(x, y, color, size) {
        let count, speed, life, baseSize;
        switch (size) {
            case 'small':
                count = 8;
                speed = 100;
                life = 0.35;
                baseSize = 2;
                break;
            case 'large':
                count = 30;
                speed = 260;
                life = 0.7;
                baseSize = 4;
                break;
            case 'medium':
            default:
                count = 16;
                speed = 180;
                life = 0.5;
                baseSize = 3;
                break;
        }

        for (let i = 0; i < count; i++) {
            const p = this._acquire();
            if (!p) return;

            const angle = Math.random() * Math.PI * 2;
            const spd = speed * (0.4 + Math.random() * 0.6);

            p.active = true;
            p.x = x + (Math.random() - 0.5) * 6;
            p.y = y + (Math.random() - 0.5) * 6;
            p.vx = Math.cos(angle) * spd;
            p.vy = Math.sin(angle) * spd;
            p.life = life * (0.5 + Math.random() * 0.5);
            p.maxLife = p.life;
            p.color = color;
            p.size = baseSize + Math.random() * 2;
            p.type = Math.random() < 0.3 ? 'square' : 'circle';
        }

        // Central ring particle for larger explosions
        if (size === 'medium' || size === 'large') {
            const ring = this._acquire();
            if (ring) {
                ring.active = true;
                ring.x = x;
                ring.y = y;
                ring.vx = 0;
                ring.vy = 0;
                ring.life = 0.3;
                ring.maxLife = 0.3;
                ring.color = color;
                ring.size = size === 'large' ? 20 : 12;
                ring.type = 'ring';
            }
        }
    },

    // -------------------------------------------------------
    //  Dash trail — cyan energy sparks behind player
    // -------------------------------------------------------
    emitDash(x, y, angle) {
        const count = 4;
        const cyan = CONFIG.COLORS.ACCENT_CYAN;
        for (let i = 0; i < count; i++) {
            const p = this._acquire();
            if (!p) return;

            const spread = (Math.random() - 0.5) * 0.8;
            const a = angle + Math.PI + spread; // opposite direction
            const spd = 40 + Math.random() * 60;

            p.active = true;
            p.x = x + (Math.random() - 0.5) * 8;
            p.y = y + (Math.random() - 0.5) * 8;
            p.vx = Math.cos(a) * spd;
            p.vy = Math.sin(a) * spd;
            p.life = 0.2 + Math.random() * 0.15;
            p.maxLife = p.life;
            p.color = cyan;
            p.size = 1.5 + Math.random() * 2;
            p.type = 'spark';
        }
    },

    // -------------------------------------------------------
    //  Muzzle flash — directional burst at barrel
    // -------------------------------------------------------
    emitMuzzleFlash(x, y, angle, color) {
        const count = 3;
        for (let i = 0; i < count; i++) {
            const p = this._acquire();
            if (!p) return;

            const spread = (Math.random() - 0.5) * 0.5;
            const a = angle + spread;
            const spd = 80 + Math.random() * 80;

            p.active = true;
            p.x = x;
            p.y = y;
            p.vx = Math.cos(a) * spd;
            p.vy = Math.sin(a) * spd;
            p.life = 0.08 + Math.random() * 0.08;
            p.maxLife = p.life;
            p.color = color;
            p.size = 2 + Math.random() * 2;
            p.type = 'circle';
        }
    },

    // -------------------------------------------------------
    //  Hit spark — small burst at impact point
    // -------------------------------------------------------
    emitHit(x, y, color) {
        const count = 5;
        for (let i = 0; i < count; i++) {
            const p = this._acquire();
            if (!p) return;

            const angle = Math.random() * Math.PI * 2;
            const spd = 50 + Math.random() * 80;

            p.active = true;
            p.x = x;
            p.y = y;
            p.vx = Math.cos(angle) * spd;
            p.vy = Math.sin(angle) * spd;
            p.life = 0.15 + Math.random() * 0.15;
            p.maxLife = p.life;
            p.color = color;
            p.size = 1.5 + Math.random() * 1.5;
            p.type = 'spark';
        }
    },

    // -------------------------------------------------------
    //  Shard pickup sparkle — golden twinkle
    // -------------------------------------------------------
    emitShardSparkle(x, y) {
        const color = CONFIG.COLORS.SHARD; // '#fde047'
        const count = 6;
        for (let i = 0; i < count; i++) {
            const p = this._acquire();
            if (!p) return;

            const angle = Math.random() * Math.PI * 2;
            const spd = 30 + Math.random() * 50;

            p.active = true;
            p.x = x + (Math.random() - 0.5) * 10;
            p.y = y + (Math.random() - 0.5) * 10;
            p.vx = Math.cos(angle) * spd;
            p.vy = Math.sin(angle) * spd;
            p.life = 0.3 + Math.random() * 0.2;
            p.maxLife = p.life;
            p.color = color;
            p.size = 1 + Math.random() * 2;
            p.type = 'square';
        }
    },

    // -------------------------------------------------------
    //  Shield break — expanding cyan burst
    // -------------------------------------------------------
    emitShieldBreak(x, y) {
        const color = CONFIG.COLORS.SHIELD_GLOW;
        const count = 20;
        for (let i = 0; i < count; i++) {
            const p = this._acquire();
            if (!p) return;

            const angle = Math.random() * Math.PI * 2;
            const spd = 120 + Math.random() * 120;

            p.active = true;
            p.x = x + (Math.random() - 0.5) * 16;
            p.y = y + (Math.random() - 0.5) * 16;
            p.vx = Math.cos(angle) * spd;
            p.vy = Math.sin(angle) * spd;
            p.life = 0.4 + Math.random() * 0.3;
            p.maxLife = p.life;
            p.color = color;
            p.size = 2 + Math.random() * 3;
            p.type = Math.random() < 0.5 ? 'spark' : 'square';
        }

        // Central ring
        const ring = this._acquire();
        if (ring) {
            ring.active = true;
            ring.x = x;
            ring.y = y;
            ring.vx = 0;
            ring.vy = 0;
            ring.life = 0.35;
            ring.maxLife = 0.35;
            ring.color = CONFIG.COLORS.ACCENT_CYAN;
            ring.size = 24;
            ring.type = 'ring';
        }
    },

    // -------------------------------------------------------
    //  Overheat — orange/red smoke puffs from player
    // -------------------------------------------------------
    emitOverheat(x, y) {
        const count = 3;
        for (let i = 0; i < count; i++) {
            const p = this._acquire();
            if (!p) return;

            const angle = -Math.PI / 2 + (Math.random() - 0.5) * 1.2; // mostly upward
            const spd = 20 + Math.random() * 30;

            p.active = true;
            p.x = x + (Math.random() - 0.5) * 12;
            p.y = y + (Math.random() - 0.5) * 6;
            p.vx = Math.cos(angle) * spd;
            p.vy = Math.sin(angle) * spd;
            p.life = 0.3 + Math.random() * 0.2;
            p.maxLife = p.life;
            p.color = Math.random() < 0.5 ? CONFIG.COLORS.HEAT_ORANGE : CONFIG.COLORS.HEAT_RED;
            p.size = 2 + Math.random() * 3;
            p.type = 'circle';
        }
    },

    // -------------------------------------------------------
    //  Floating Text — generic
    // -------------------------------------------------------
    addFloatingText(x, y, text, color, size) {
        this.floatingTexts.push({
            x: x,
            y: y,
            vy: -60,
            text: text,
            color: color,
            life: 0.9,
            maxLife: 0.9,
            size: size || 14
        });
    },

    // -------------------------------------------------------
    //  Damage Number — red by default, scales with damage
    // -------------------------------------------------------
    addDamageNumber(x, y, damage) {
        const rounded = Math.round(damage);
        const size = rounded >= 30 ? 18 : rounded >= 15 ? 15 : 12;
        this.floatingTexts.push({
            x: x + (Math.random() - 0.5) * 16,
            y: y + (Math.random() - 0.5) * 10,
            vy: -60,
            text: String(rounded),
            color: CONFIG.COLORS.DAMAGE_TEXT,
            life: 0.8,
            maxLife: 0.8,
            size: size
        });
    },

    // -------------------------------------------------------
    //  Screen Shake
    // -------------------------------------------------------
    shake(intensity) {
        this.screenShake.intensity = Math.max(this.screenShake.intensity, intensity);
        this.screenShake.duration = Math.max(this.screenShake.duration, 0.25);
    },

    getShakeOffset() {
        if (this.screenShake.intensity <= 0.1) return { x: 0, y: 0 };
        const int = this.screenShake.intensity;
        return {
            x: (Math.random() - 0.5) * 2 * int,
            y: (Math.random() - 0.5) * 2 * int
        };
    },

    // -------------------------------------------------------
    //  Render: Particles
    // -------------------------------------------------------
    drawParticles(ctx) {
        for (let i = 0; i < this.particles.length; i++) {
            const p = this.particles[i];
            if (!p.active) continue;

            const alpha = Math.max(0, p.life / p.maxLife);
            ctx.globalAlpha = alpha;

            switch (p.type) {
                case 'circle':
                    ctx.fillStyle = p.color;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
                    ctx.fill();
                    break;

                case 'square':
                    ctx.fillStyle = p.color;
                    const half = p.size * alpha;
                    ctx.fillRect(p.x - half, p.y - half, half * 2, half * 2);
                    break;

                case 'spark': {
                    // Elongated line in direction of velocity
                    const len = Math.sqrt(p.vx * p.vx + p.vy * p.vy);
                    if (len < 0.1) break;
                    const nx = p.vx / len;
                    const ny = p.vy / len;
                    const trailLen = Math.min(len * 0.06, 6) * alpha;
                    ctx.strokeStyle = p.color;
                    ctx.lineWidth = p.size * 0.6 * alpha;
                    ctx.beginPath();
                    ctx.moveTo(p.x - nx * trailLen, p.y - ny * trailLen);
                    ctx.lineTo(p.x + nx * trailLen, p.y + ny * trailLen);
                    ctx.stroke();
                    break;
                }

                case 'ring': {
                    // Expanding ring that fades out
                    const progress = 1 - (p.life / p.maxLife);
                    const radius = p.size * (0.3 + progress * 0.7);
                    ctx.strokeStyle = p.color;
                    ctx.lineWidth = Math.max(0.5, (1 - progress) * 2.5);
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
                    ctx.stroke();
                    break;
                }
            }
        }
        ctx.globalAlpha = 1;
    },

    // -------------------------------------------------------
    //  Render: Floating Texts
    // -------------------------------------------------------
    drawFloatingTexts(ctx) {
        for (let i = 0; i < this.floatingTexts.length; i++) {
            const ft = this.floatingTexts[i];
            const alpha = Math.max(0, ft.life / ft.maxLife);

            ctx.globalAlpha = alpha;
            ctx.fillStyle = ft.color;
            ctx.font = `bold ${ft.size}px monospace`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            // Slight scale-up on spawn for pop effect
            const scale = ft.life / ft.maxLife;
            const popSize = scale > 0.85 ? 1 + (1 - (scale - 0.85) / 0.15) * 0.3 : 1;

            ctx.save();
            ctx.translate(ft.x, ft.y);
            ctx.scale(popSize, popSize);
            ctx.fillText(ft.text, 0, 0);
            ctx.restore();
        }
        ctx.globalAlpha = 1;
    }
};
