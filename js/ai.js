// ===== RIFT BASTION — Enemy AI & FSM System =====

const AI = {
    // Steer NPC toward target position with obstacle sliding and neighbor separation
    moveToward(npc, targetX, targetY, speed, dt, npcs, walls) {
        const dx = targetX - npc.x;
        const dy = targetY - npc.y;
        const d = Math.hypot(dx, dy) || 1;

        // Arrival slowdown within 50px
        const arrival = Math.min(1, d / 50);
        let vx = (dx / d) * speed * arrival;
        let vy = (dy / d) * speed * arrival;

        // Separation from neighboring NPCs
        const sepRange = CONFIG.AI.SEPARATION_RANGE;
        const sepForce = CONFIG.AI.SEPARATION_FORCE;
        for (let i = 0; i < npcs.length; i++) {
            const other = npcs[i];
            if (other === npc || other.dead) continue;
            const ox = npc.x - other.x;
            const oy = npc.y - other.y;
            const od = Math.hypot(ox, oy);
            if (od > 0 && od < sepRange) {
                vx += (ox / od) * sepForce;
                vy += (oy / od) * sepForce;
            }
        }

        npc.x += vx * dt;
        npc.y += vy * dt;
        Collision.slideResolve(npc, npc.radius, walls);
    },

    // Broadcast alarm to all allies within ALARM_RADIUS (220px)
    broadcastAlarm(sourceNpc, npcs) {
        const alarmRadius = CONFIG.AI.ALARM_RADIUS;
        for (let i = 0; i < npcs.length; i++) {
            const ally = npcs[i];
            if (ally !== sourceNpc && !ally.dead) {
                if (Collision.distance(ally, sourceNpc) < alarmRadius) {
                    ally.alarm = true;
                }
            }
        }
    },

    // Update single NPC's FSM state and actions
    updateNpc(npc, dt, player, nexus, walls, npcs, difficulty, gameState) {
        if (npc.dead) return;

        const T = npc.config;
        const dp = Collision.distance(npc, player);
        const aggroRange = T.senseRange * difficulty.aggroMult;
        const canSee = dp <= aggroRange && Collision.lineOfSight(npc, player, walls);
        const isLowHp = npc.hp < npc.maxHp * CONFIG.AI.LOW_HP_THRESHOLD;
        const distToAnchor = Math.hypot(npc.x - npc.anchorX, npc.y - npc.anchorY);

        npc.seenTimer = canSee ? 0 : (npc.seenTimer + dt);
        npc.cooldown -= dt;
        if (npc.hitFlash > 0) npc.hitFlash = Math.max(0, npc.hitFlash - dt);

        // Advance sprite animation timer
        if (typeof npc.animTimer === 'number') {
            npc.animTimer += dt * 8;
        }

        // Brute contact melee damage against player
        if (npc.type === 'brute' && dp < npc.radius + player.radius + 4) {
            Weapons.hurtPlayer(player, CONFIG.ENEMIES.brute.meleeDPS * dt, gameState);
        }

        // FSM State transitions and execution
        switch (npc.state) {
            case 'PATROL': {
                if (npc.isRaid) {
                    npc.state = 'RAID';
                    break;
                }

                // Pick new wander target when reached
                if (Math.hypot(npc.x - npc.patrolTarget.x, npc.y - npc.patrolTarget.y) < 8) {
                    const wanderR = CONFIG.AI.PATROL_WANDER_RADIUS;
                    npc.patrolTarget = {
                        x: npc.anchorX + (Math.random() - 0.5) * wanderR * 2,
                        y: npc.anchorY + (Math.random() - 0.5) * wanderR * 2
                    };
                }

                if (T.speed > 0) {
                    this.moveToward(npc, npc.patrolTarget.x, npc.patrolTarget.y, T.speed * CONFIG.AI.PATROL_SPEED_MULT, dt, npcs, walls);
                }

                // Check transition to ALERT
                if (canSee || npc.alarm) {
                    npc.state = 'ALERT';
                    npc.stateTimer = 0;
                    npc.alarm = false;
                    this.broadcastAlarm(npc, npcs);
                }
                break;
            }

            case 'ALERT': {
                // Delayed reaction timer (0.4s default)
                npc.stateTimer = canSee ? (npc.stateTimer + dt) : 0;
                if (npc.stateTimer >= CONFIG.AI.ALERT_REACTION_TIME) {
                    npc.state = 'CHASE';
                } else if (npc.seenTimer > CONFIG.AI.ALERT_TIMEOUT) {
                    npc.state = 'PATROL';
                }
                break;
            }

            case 'CHASE': {
                if (T.speed > 0) {
                    this.moveToward(npc, player.x, player.y, T.speed, dt, npcs, walls);
                }

                // Leash check or retreat if low HP
                if (distToAnchor > npc.leash || isLowHp) {
                    npc.state = 'RETREAT';
                } else if (dp <= T.stopDist && canSee) {
                    npc.state = 'ATTACK';
                    npc.telegraphTimer = 0;
                }
                break;
            }

            case 'ATTACK': {
                // Strafe behavior while attacking
                if (T.speed > 0) {
                    const strafeAngle = Math.atan2(player.y - npc.y, player.x - npc.x) + (Math.PI / 2) * npc.strafeDir;
                    const strafeTargetX = npc.x + Math.cos(strafeAngle) * 50;
                    const strafeTargetY = npc.y + Math.sin(strafeAngle) * 50;
                    this.moveToward(npc, strafeTargetX, strafeTargetY, T.speed * CONFIG.AI.ATTACK_STRAFE_MULT, dt, npcs, walls);
                }

                // Attack execution
                if (npc.type === 'sniper') {
                    npc.telegraphTimer += dt;
                    if (npc.telegraphTimer >= CONFIG.AI.SNIPER_TELEGRAPH_TIME) {
                        Weapons.fireEnemy(npc, player, difficulty);
                        npc.telegraphTimer = 0;
                        if (typeof GameAudio !== 'undefined') GameAudio.play('shoot_rail');
                    }
                } else if (npc.cooldown <= 0 && T.fireRate > 0) {
                    Weapons.fireEnemy(npc, player, difficulty);
                    npc.cooldown = T.fireRate;
                    if (typeof GameAudio !== 'undefined') GameAudio.play('shoot_pulse');
                }

                // Transitions
                if (isLowHp) {
                    npc.state = 'RETREAT';
                } else if (dp > T.stopDist * 1.2 || !canSee) {
                    npc.state = 'CHASE';
                }
                break;
            }

            case 'RETREAT': {
                // Retreat to anchor position and regenerate HP slowly
                if (T.speed > 0) {
                    this.moveToward(npc, npc.anchorX, npc.anchorY, T.speed * CONFIG.AI.RETREAT_SPEED_MULT, dt, npcs, walls);
                }
                npc.hp = Math.min(npc.maxHp, npc.hp + npc.maxHp * CONFIG.AI.RETREAT_HEAL_RATE * dt);

                if (canSee && dp <= aggroRange * 0.9 && !isLowHp) {
                    npc.state = 'ALERT';
                } else if (distToAnchor < 6 || T.speed === 0) {
                    npc.state = 'PATROL';
                }
                break;
            }

            case 'RAID': {
                const distToNexus = Collision.distance(npc, nexus);
                const attackDist = (npc.type === 'brute') ? (nexus.radius + npc.radius) : (T.stopDist * 0.8);

                if (distToNexus > attackDist) {
                    this.moveToward(npc, nexus.x, nexus.y, T.speed || 60, dt, npcs, walls);
                } else if (npc.type === 'brute') {
                    // Melee siege damage against Nexus
                    nexus.hp -= CONFIG.RAID.NEXUS_ATTACK_DPS * dt * difficulty.damageMult;
                    if (typeof Effects !== 'undefined' && Math.random() < 0.2) {
                        Effects.emit(nexus.x, nexus.y, 2, CONFIG.COLORS.NEXUS_CYAN, 80, 0.3);
                    }
                } else if (npc.cooldown <= 0 && T.fireRate > 0) {
                    Weapons.fireEnemy(npc, nexus, difficulty);
                    npc.cooldown = T.fireRate;
                }

                // If player gets too close to raider, switch to ALERT
                if (canSee && dp < 150) {
                    npc.state = 'ALERT';
                    npc.stateTimer = 0;
                }
                break;
            }
        }
    }
};
