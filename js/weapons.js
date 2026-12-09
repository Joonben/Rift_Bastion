// ===== RIFT BASTION — Weapons System =====

const Weapons = {
    playerBullets: [],
    enemyBullets: [],
    playerBulletPool: [],
    enemyBulletPool: [],

    acquireBullet(pool) { return pool.pop() || {}; },
    recycleBullet(bullet, pool) {
        bullet.trail = null;
        bullet.hitSet = null;
        pool.push(bullet);
    },

    // Fire player weapon
    fire(player, mouseX, mouseY, weaponIndex) {
        const w = CONFIG.WEAPONS[weaponIndex];
        if (player.cooldown > 0 || player.overheat > 0) return false;

        player.cooldown = 1 / w.rate;
        player.firing = true;

        const angle = Math.atan2(mouseY - player.y, mouseX - player.x);

        for (let i = 0; i < w.count; i++) {
            const spread = angle + (Math.random() - 0.5) * w.spread;
            const bullet = this.acquireBullet(this.playerBulletPool);
            Object.assign(bullet, {
                x: player.x + Math.cos(angle) * 14,
                y: player.y + Math.sin(angle) * 14,
                prevX: player.x + Math.cos(angle) * 14,
                prevY: player.y + Math.sin(angle) * 14,
                vx: Math.cos(spread) * w.speed,
                vy: Math.sin(spread) * w.speed,
                damage: w.damage, life: w.life, pierce: w.pierce || 1,
                trail: [], hitSet: new Set(), color: w.color, weaponIndex
            });
            this.playerBullets.push(bullet);
        }

        // Apply heat
        if (player.overclockTimer <= 0) {
            player.heat += w.heat;
        }
        if (player.heat >= CONFIG.PLAYER.HEAT_MAX) {
            player.overheat = CONFIG.PLAYER.OVERHEAT_LOCKOUT;
            player.heat = CONFIG.PLAYER.HEAT_MAX;
            Effects.emitOverheat(player.x, player.y);
            if (typeof GameAudio !== 'undefined') GameAudio.play('overheat');
        }

        // Audio
        if (typeof GameAudio !== 'undefined') {
            if (weaponIndex === 0) GameAudio.play('shoot_pulse');
            else if (weaponIndex === 1) GameAudio.play('shoot_scatter');
            else GameAudio.play('shoot_rail');
        }

        // Muzzle flash
        Effects.emitMuzzleFlash(
            player.x + Math.cos(angle) * 14,
            player.y + Math.sin(angle) * 14,
            angle,
            w.color
        );

        return true;
    },

    // Fire enemy bullet
    fireEnemy(enemy, target, difficulty) {
        if (!enemy.config.damage || this.enemyBullets.length >= difficulty.maxBullets) return;

        const angle = Math.atan2(target.y - enemy.y, target.x - enemy.x) +
            (enemy.type === 'sniper' ? 0 : (Math.random() - 0.5) * 0.16);
        const speed = enemy.type === 'sniper' ? enemy.config.bulletSpeed : 260;

        const bullet = this.acquireBullet(this.enemyBulletPool);
        Object.assign(bullet, {
            x: enemy.x, y: enemy.y, prevX: enemy.x, prevY: enemy.y,
            vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
            damage: enemy.config.damage * difficulty.damageMult,
            life: 3, color: enemy.config.color, big: enemy.type === 'sniper'
        });
        this.enemyBullets.push(bullet);
    },

    // Update all bullets
    update(dt, walls, npcs, bases, player, nexus, gameState) {
        // Update player bullets
        for (let i = this.playerBullets.length - 1; i >= 0; i--) {
            const b = this.playerBullets[i];

            // Trail
            b.trail.push(b.x, b.y);
            if (b.trail.length > CONFIG.PARTICLES.TRAIL_MAX_POINTS) {
                b.trail.splice(0, 2);
            }

            b.prevX = b.x; b.prevY = b.y;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.life -= dt;

            const wallHit = Collision.firstWallOnSegment(b.prevX, b.prevY, b.x, b.y, walls, 2);
            if (wallHit && wallHit.kind === 'brick') {
                wallHit.hp -= b.damage >= 40 ? 2 : 1;
                if (wallHit.hp <= 0) wallHit.dead = true;
            }
            let dead = b.life <= 0 || !!wallHit;

            // Check NPC hits
            if (!dead) {
                for (const n of npcs) {
                    if (n.dead || b.hitSet.has(n)) continue;
                    if (Math.hypot(n.x - b.x, n.y - b.y) < n.radius + 3) {
                        b.hitSet.add(n);
                        this.hitEnemy(n, b.damage, gameState);
                        gameState.hits++;
                        gameState.totalHits++;
                        if (--b.pierce <= 0) { dead = true; break; }
                    }
                }
            }

            // Check base hits
            if (!dead) {
                for (const base of bases) {
                    if (base.dead) continue;
                    if (Math.hypot(base.x - b.x, base.y - b.y) < base.size / 2 + 4) {
                        this.hitBase(base, b.damage, bases, gameState, player);
                        gameState.hits++;
                        gameState.totalHits++;
                        dead = true;
                        break;
                    }
                }
            }

            if (dead) {
                Effects.emitHit(b.x, b.y, '#fff');
                this.playerBullets.splice(i, 1);
                this.recycleBullet(b, this.playerBulletPool);
            }
        }

        // Update enemy bullets
        for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
            const b = this.enemyBullets[i];
            b.prevX = b.x; b.prevY = b.y;
            b.x += b.vx * dt;
            b.y += b.vy * dt;
            b.life -= dt;

            let dead = b.life <= 0 || !!Collision.firstWallOnSegment(b.prevX, b.prevY, b.x, b.y, walls, 2);

            // Check player hit
            if (!dead && Collision.distance(b, player) < player.radius + 3 && player.invulnerable <= 0) {
                this.hurtPlayer(player, b.damage, gameState);
                dead = true;
            }

            // Check nexus hit
            if (!dead && Collision.distance(b, nexus) < nexus.radius) {
                nexus.hp -= b.damage * CONFIG.NEXUS.ENEMY_BULLET_REDUCTION;
                Effects.emit(b.x, b.y, 4, CONFIG.COLORS.NEXUS_GLOW, 80, 0.3);
                if (typeof GameAudio !== 'undefined') GameAudio.play('nexus_hit');
                dead = true;
            }

            if (dead) {
                this.enemyBullets.splice(i, 1);
                this.recycleBullet(b, this.enemyBulletPool);
            }
        }
    },

    // Damage an enemy
    hitEnemy(enemy, damage, gameState) {
        enemy.hp -= damage;
        enemy.hitFlash = 0.1;
        Effects.emit(enemy.x, enemy.y, 3, enemy.config.color, 100, 0.3);
        Effects.addDamageNumber(enemy.x, enemy.y - enemy.radius - 5, damage);
        if (typeof GameAudio !== 'undefined') GameAudio.play('enemy_hit');

        // Alert if patrolling
        if (enemy.state === 'PATROL' && !enemy.isRaid) {
            enemy.state = 'ALERT';
            enemy.stateTimer = 0;
            this.triggerAlarm(enemy, gameState.npcs);
        }

        if (enemy.hp <= 0 && !enemy.dead) {
            enemy.dead = true;
            enemy.deathTimer = 0.3;
            gameState.kills++;
            gameState.recentKills++;
            Effects.emitExplosion(enemy.x, enemy.y, enemy.config.color, 'medium');
            if (typeof GameAudio !== 'undefined') GameAudio.play('enemy_destroy');

            // Drop shards
            const drop = CONFIG.FORGE.DROP_FROM_ENEMY;
            const count = drop.min + Math.floor(Math.random() * (drop.max - drop.min + 1));
            this.dropShards(enemy.x, enemy.y, count, gameState);
        }
    },

    // Damage a base
    hitBase(base, damage, allBases, gameState, player) {
        // Check generator shield
        const shielded = base.type !== 'G' &&
            allBases.some(g => g.type === 'G' && !g.dead &&
                Collision.distance(g, base) < CONFIG.BASES.G.shieldRadius);
        const actualDamage = shielded ? damage * (1 - CONFIG.BASES.G.shieldReduction) : damage;

        base.hp -= actualDamage;
        Effects.emit(base.x, base.y, 2, base.color, 90, 0.3);
        Effects.addDamageNumber(base.x, base.y - base.size / 2 - 10, Math.round(actualDamage));

        if (base.hp <= 0 && !base.dead) {
            base.dead = true;
            Effects.emitExplosion(base.x, base.y, base.color, 'large');
            Effects.shake(0.6);
            if (typeof GameAudio !== 'undefined') GameAudio.play('base_destroy');
            this.dropShards(base.x, base.y, CONFIG.FORGE.DROP_FROM_BASE, gameState);

            // Generator destruction gives overclock
            if (base.type === 'G') {
                player.overclockTimer = CONFIG.PLAYER.OVERCLOCK_DURATION;
            }
        }
    },

    // Hurt the player
    hurtPlayer(player, damage, gameState) {
        if (player.invulnerable > 0) return;
        player.hp -= damage;
        gameState.damageIn += damage;
        Effects.shake(0.25);
        Effects.emit(player.x, player.y, 6, '#f87171', 120, 0.3);
        Effects.addDamageNumber(player.x, player.y - 15, Math.round(damage));
        if (typeof GameAudio !== 'undefined') GameAudio.play('player_hit');
    },

    // Trigger alarm chain
    triggerAlarm(enemy, npcs) {
        for (const other of npcs) {
            if (other !== enemy && Collision.distance(other, enemy) < CONFIG.AI.ALARM_RADIUS) {
                other.alarm = true;
            }
        }
    },

    // Drop shards
    dropShards(x, y, count, gameState) {
        for (let i = 0; i < count; i++) {
            gameState.shardPickups.push({
                x: x + (Math.random() - 0.5) * 30,
                y: y + (Math.random() - 0.5) * 30,
                sparkle: Math.random() * Math.PI * 2
            });
        }
    },

    // Clear all bullets
    clear() {
        while (this.playerBullets.length) this.recycleBullet(this.playerBullets.pop(), this.playerBulletPool);
        while (this.enemyBullets.length) this.recycleBullet(this.enemyBullets.pop(), this.enemyBulletPool);
    }
};
