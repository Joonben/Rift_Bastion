// ===== RIFT BASTION — Sprites & Graphics Asset Engine =====

const Sprites = {
    loaded: false,
    images: {},
    currentLevel: 1,

    // Asset manifest mapping to user-provided images
    manifest: {
        player: 'assets/sprites/player.png',
        guard: 'assets/sprites/guard.png',
        sniper: 'assets/sprites/sniper.png',
        brute: 'assets/sprites/brute.png',
        skirmisher: 'assets/sprites/skirmisher.png',
        coin: 'assets/sprites/coin.png',
        nexus_core: 'assets/sprites/nexus_core.png',
        nexus_pillar: 'assets/sprites/nexus_pillar.png',
        tower_outpost: 'assets/sprites/tower_outpost.png',
        tower_barracks: 'assets/sprites/tower_barracks.png',
        tower_generator: 'assets/sprites/tower_generator.png',
        base_outpost: 'assets/sprites/base_outpost.png',
        base_barracks: 'assets/sprites/base_barracks.png',
        base_generator: 'assets/sprites/base_generator.png',
        wall_1: 'assets/sprites/wall_1.png',
        wall_2: 'assets/sprites/wall_2.png',
        wall_3: 'assets/sprites/wall_3.png',
        wall_4: 'assets/sprites/wall_4.png',
        floor_1: 'assets/sprites/floor_1.png',
        floor_2: 'assets/sprites/floor_2.png',
        floor_3: 'assets/sprites/floor_3.png',
        floor_4: 'assets/sprites/floor_4.png',
        pulse_blaster: 'assets/sprites/pulse_blaster.png',
        scatter_burst: 'assets/sprites/scatter_burst.png',
        rail_lancer: 'assets/sprites/rail_lancer.png'
    },

    // Asynchronous loader with Promise
    init() {
        return new Promise((resolve) => {
            const keys = Object.keys(this.manifest);
            let loadedCount = 0;
            const total = keys.length;

            if (total === 0) {
                this.loaded = true;
                resolve();
                return;
            }

            keys.forEach((key) => {
                const img = new Image();
                img.onload = () => {
                    this.images[key] = img;
                    loadedCount++;
                    if (loadedCount >= total) {
                        this.loaded = true;
                        resolve();
                    }
                };
                img.onerror = () => {
                    console.warn(`[Sprites] Failed to load asset: ${key} (${this.manifest[key]})`);
                    loadedCount++;
                    if (loadedCount >= total) {
                        this.loaded = true;
                        resolve();
                    }
                };
                img.src = this.manifest[key];
            });
        });
    },

    get(key) {
        return this.images[key] || null;
    },

    // Generate thematic offscreen background canvas for each sector level
    createBackground(level = 1) {
        const bg = document.createElement('canvas');
        bg.width = CONFIG.WIDTH;
        bg.height = CONFIG.HEIGHT;
        const g = bg.getContext('2d');
        if (!g) {
            console.warn('[Sprites] Offscreen 2D context unavailable; using an empty background.');
            return bg;
        }

        const lvl = Math.max(1, Math.min(4, level));
        const floorImg = this.get(`floor_${lvl}`);

        if (floorImg && floorImg.complete && floorImg.naturalWidth > 0) {
            const pattern = g.createPattern(floorImg, 'repeat');
            g.fillStyle = pattern;
            g.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

            // Sci-fi atmospheric tint per level
            let tintColor = 'rgba(10, 15, 26, 0.45)';
            if (lvl === 1) tintColor = 'rgba(25, 20, 15, 0.45)'; // Desert outpost
            else if (lvl === 2) tintColor = 'rgba(20, 10, 30, 0.45)'; // Cyber ruins
            else if (lvl === 3) tintColor = 'rgba(10, 25, 20, 0.45)'; // Toxic lab
            else if (lvl === 4) tintColor = 'rgba(30, 10, 10, 0.45)'; // Molten core
            g.fillStyle = tintColor;
            g.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
        } else {
            g.fillStyle = CONFIG.COLORS.BG_DARK;
            g.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);
        }

        // Tactical grid overlay (32px and 128px)
        g.strokeStyle = 'rgba(255, 255, 255, 0.04)';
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

        g.strokeStyle = 'rgba(34, 211, 238, 0.08)';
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

        // Heavy dark vignette around screen edges
        const vignette = g.createRadialGradient(
            CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2, CONFIG.HEIGHT * 0.35,
            CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2, CONFIG.HEIGHT * 0.95
        );
        vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vignette.addColorStop(1, 'rgba(2, 6, 23, 0.85)');
        g.fillStyle = vignette;
        g.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

        return bg;
    },

    // Draw sci-fi barricade walls using sector wall textures
    drawWalls(ctx, walls, level = 1) {
        if (!walls || !walls.length) return;
        const lvl = Math.max(1, Math.min(4, level));
        const wallImg = this.get(`wall_${lvl}`);

        for (let i = 0; i < walls.length; i++) {
            const w = walls[i];

            // If wall is moving (Level 3+), draw vertical track guide rails
            if (w.isMoving && typeof w.minY === 'number') {
                ctx.save();
                const railColor = (lvl === 4) ? 'rgba(239, 68, 68, 0.28)' : 'rgba(34, 211, 238, 0.25)';
                ctx.strokeStyle = railColor;
                ctx.lineWidth = 2;
                ctx.setLineDash([4, 6]);
                ctx.beginPath();
                ctx.moveTo(w.x + w.w / 2, w.minY);
                ctx.lineTo(w.x + w.w / 2, w.maxY + w.h);
                ctx.stroke();

                // Rail endpoint anchors
                ctx.fillStyle = railColor;
                ctx.fillRect(w.x + w.w / 2 - 5, w.minY - 2, 10, 3);
                ctx.fillRect(w.x + w.w / 2 - 5, w.maxY + w.h - 1, 10, 3);
                ctx.restore();
            }

            // Ambient drop shadow
            ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
            ctx.fillRect(w.x + 4, w.y + 4, w.w, w.h);

            // Wall texture filling
            if (wallImg && wallImg.complete && wallImg.naturalWidth > 0) {
                ctx.save();
                ctx.beginPath();
                ctx.rect(w.x, w.y, w.w, w.h);
                ctx.clip();
                const pattern = ctx.createPattern(wallImg, 'repeat');
                ctx.fillStyle = pattern;
                ctx.fillRect(w.x, w.y, w.w, w.h);
                // Dark sci-fi overlay
                ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
                ctx.fillRect(w.x, w.y, w.w, w.h);
                ctx.restore();
            } else {
                ctx.fillStyle = '#1e293b';
                ctx.fillRect(w.x, w.y, w.w, w.h);
            }

            // High-tech metallic border
            ctx.strokeStyle = w.isMoving ? ((lvl === 4) ? '#f87171' : '#38bdf8') : '#475569';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);

            // Energy slit in center
            ctx.fillStyle = (lvl === 4) ? 'rgba(239, 68, 68, 0.7)' : 'rgba(34, 211, 238, 0.6)';
            ctx.shadowColor = (lvl === 4) ? '#ef4444' : '#22d3ee';
            ctx.shadowBlur = w.isMoving ? 6 : 4;
            if (w.w >= w.h) {
                ctx.fillRect(w.x + 6, w.y + w.h / 2 - 1, w.w - 12, 2);
            } else {
                ctx.fillRect(w.x + w.w / 2 - 1, w.y + 6, 2, w.h - 12);
            }
            ctx.shadowBlur = 0;

            // Moving servo indicator light caps
            if (w.isMoving) {
                ctx.fillStyle = (w.dir > 0) ? '#f59e0b' : '#38bdf8';
                ctx.fillRect(w.x + 2, w.y + 2, w.w - 4, 2);
                ctx.fillRect(w.x + 2, w.y + w.h - 4, w.w - 4, 2);
            }
        }
    },

    // Convert 2D angle to 4-way direction row index (0: Down, 1: Up, 2: Left, 3: Right)
    getDirectionRow(angle) {
        // Normalize angle to [-PI, PI]
        let a = angle;
        while (a > Math.PI) a -= Math.PI * 2;
        while (a < -Math.PI) a += Math.PI * 2;

        if (a >= -Math.PI / 4 && a <= Math.PI / 4) {
            return 3; // Right
        } else if (a > Math.PI / 4 && a < 3 * Math.PI / 4) {
            return 0; // Down
        } else if (a < -Math.PI / 4 && a > -3 * Math.PI / 4) {
            return 1; // Up
        } else {
            return 2; // Left
        }
    },

    // Draw Player using extracted sprite sheet
    drawPlayer(ctx, player, time) {
        if (!player || typeof player.x !== 'number') return;
        const img = this.get('player');

        ctx.save();
        ctx.translate(player.x, player.y);

        // Invulnerability flicker
        if (player.invulnerable > 0) {
            const flicker = Math.sin(time * 35) > 0;
            if (flicker) {
                ctx.strokeStyle = 'rgba(103, 232, 249, 0.8)';
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.arc(0, 0, player.radius + 8, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.globalAlpha = flicker ? 0.6 : 0.95;
        }

        // Overclock golden aura
        if (player.overclockTimer > 0) {
            ctx.save();
            ctx.strokeStyle = `rgba(251, 191, 36, ${0.4 + 0.3 * Math.sin(time * 12)})`;
            ctx.lineWidth = 2;
            ctx.shadowColor = '#f59e0b';
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(0, 0, player.radius + 12, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
        }

        // Tactical Dash Ghosting Trail
        if (player.dashTimer > 0) {
            ctx.fillStyle = 'rgba(34, 211, 238, 0.4)';
            ctx.beginPath();
            ctx.arc(-player.dashVx * 0.04, -player.dashVy * 0.04, player.radius + 4, 0, Math.PI * 2);
            ctx.fill();
        }

        // Thruster flame when moving or dashing
        if (player.moving || player.dashTimer > 0) {
            const moveAngle = Math.atan2(player.vy, player.vx);
            const flameLen = (player.dashTimer > 0) ? 18 : (8 + Math.sin(time * 25) * 3);
            ctx.save();
            ctx.rotate(moveAngle + Math.PI); // Point backwards
            const flameGrad = ctx.createLinearGradient(0, 0, flameLen, 0);
            flameGrad.addColorStop(0, '#67e8f9');
            flameGrad.addColorStop(1, 'rgba(2, 132, 199, 0)');
            ctx.fillStyle = flameGrad;
            ctx.beginPath();
            ctx.moveTo(player.radius - 2, -4);
            ctx.lineTo(player.radius + flameLen, 0);
            ctx.lineTo(player.radius - 2, 4);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        ctx.ellipse(0, player.radius + 2, 14, 6, 0, 0, Math.PI * 2);
        ctx.fill();

        // Direction & animation frame
        // Row mapping: 0=Down, 1=Up, 2=Left, 3=Right, 4=Shoot
        let row = this.getDirectionRow(player.angle);
        const isShooting = player.firing || player.muzzleFlash > 0;
        if (isShooting && row === 0) {
            row = 4; // Special shoot stance row when aiming forward/down
        }

        let col = 0;
        if (player.moving) {
            col = Math.floor(player.animTimer) % 4;
        } else if (isShooting) {
            col = Math.floor(time * 12) % 4;
        }

        if (img && img.complete && img.naturalWidth > 0) {
            const frameSize = 128;
            const drawSize = 48; // Scaled for tactical top-down perspective
            ctx.drawImage(
                img,
                col * frameSize, row * frameSize, frameSize, frameSize,
                -drawSize / 2, -drawSize / 2 - 4, drawSize, drawSize
            );
        } else {
            // Procedural fallback
            ctx.fillStyle = '#0f172a';
            ctx.beginPath();
            ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.5;
            ctx.stroke();
        }

        // Muzzle flash at weapon tip when firing
        if (player.muzzleFlash > 0) {
            const flashDist = player.radius + 16;
            const fx = Math.cos(player.angle) * flashDist;
            const fy = Math.sin(player.angle) * flashDist;
            ctx.fillStyle = '#ffffff';
            ctx.shadowColor = '#38bdf8';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(fx, fy, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
        }

        ctx.restore();
    },

    // Draw Enemy NPCs using their specific sprite sheets
    drawEnemy(ctx, n, player, time) {
        if (!n || n.dead) return;

        ctx.save();
        ctx.translate(n.x, n.y);

        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
        ctx.beginPath();
        ctx.ellipse(0, n.radius + 2, n.radius * 1.1, n.radius * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();

        // Calculate aim/movement angle
        let angle = Math.atan2(player.y - n.y, player.x - n.x);
        if (n.state === 'PATROL' && n.patrolTarget) {
            angle = Math.atan2(n.patrolTarget.y - n.y, n.patrolTarget.x - n.x);
        }

        // Hit flash tint
        if (n.hitFlash > 0) {
            ctx.filter = 'brightness(2.2) drop-shadow(0 0 6px #ffffff)';
        }

        const animT = n.animTimer || (time * 8);

        if (n.type === 'guard') {
            const img = this.get('guard');
            let row = this.getDirectionRow(angle);
            if (n.cooldown > 0.8 && row === 0) row = 4; // Shoot row
            const col = Math.floor(animT) % 4;

            if (img && img.complete && img.naturalWidth > 0) {
                const drawSize = 48;
                ctx.drawImage(
                    img,
                    col * 128, row * 128, 128, 128,
                    -drawSize / 2, -drawSize / 2 - 4, drawSize, drawSize
                );
            } else {
                ctx.fillStyle = '#1c1917';
                ctx.beginPath();
                ctx.arc(0, 0, n.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#f59e0b';
                ctx.lineWidth = 2;
                ctx.stroke();
            }

        } else if (n.type === 'sniper') {
            const img = this.get('sniper');
            const row = this.getDirectionRow(angle);
            const col = Math.floor(animT) % 4;

            if (img && img.complete && img.naturalWidth > 0) {
                const drawSize = 44;
                ctx.drawImage(
                    img,
                    col * 128, row * 128, 128, 128,
                    -drawSize / 2, -drawSize / 2 - 4, drawSize, drawSize
                );
            } else {
                ctx.fillStyle = '#2e1065';
                ctx.beginPath();
                ctx.arc(0, 0, n.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#a78bfa';
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }

        } else if (n.type === 'brute') {
            const img = this.get('brute');
            const row = this.getDirectionRow(angle);
            const col = Math.floor(animT) % 4;

            if (img && img.complete && img.naturalWidth > 0) {
                const drawSize = 64;
                ctx.drawImage(
                    img,
                    col * 160, row * 160, 160, 160,
                    -drawSize / 2, -drawSize / 2 - 8, drawSize, drawSize
                );
            } else {
                ctx.fillStyle = '#450a0a';
                ctx.beginPath();
                ctx.arc(0, 0, n.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#ef4444';
                ctx.lineWidth = 2.5;
                ctx.stroke();
            }

        } else if (n.type === 'skirm') {
            const img = this.get('skirmisher');
            // Skirmisher sheet: 0=Idle, 1=Right, 2=Left, 3=Up, 4=Down, 5=Shoot
            let row = 0;
            const dirRow = this.getDirectionRow(angle);
            if (dirRow === 3) row = 1;      // Right
            else if (dirRow === 2) row = 2; // Left
            else if (dirRow === 1) row = 3; // Up
            else if (dirRow === 0) row = 4; // Down
            if (n.cooldown > 0.6) row = 5;  // Shoot

            const col = Math.floor(animT * 1.2) % 4;

            if (img && img.complete && img.naturalWidth > 0) {
                const drawSize = 46;
                ctx.drawImage(
                    img,
                    col * 140, row * 140, 140, 140,
                    -drawSize / 2, -drawSize / 2 - 6, drawSize, drawSize
                );
            } else {
                ctx.fillStyle = '#500724';
                ctx.beginPath();
                ctx.arc(0, 0, n.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#f472b6';
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }
        }

        ctx.restore(); // Undo entity transform & filter

        // Sniper charging telegraph beam
        if (n.type === 'sniper' && n.state === 'ATTACK' && n.telegraphTimer > 0) {
            const prog = n.telegraphTimer / CONFIG.AI.SNIPER_TELEGRAPH_TIME;
            ctx.save();
            ctx.strokeStyle = `rgba(248, 113, 113, ${0.4 + prog * 0.6})`;
            ctx.lineWidth = 1 + prog * 3;
            ctx.setLineDash([6, 4]);
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(player.x, player.y);
            ctx.stroke();
            ctx.restore();
        }

        // Overhead mini health bar
        const hpPct = Math.max(0, n.hp / n.maxHp);
        const barW = Math.max(24, n.radius * 2 + 4);
        const barH = 3;
        const barY = n.y - n.radius - 9;

        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.fillRect(n.x - barW / 2, barY, barW, barH);
        ctx.fillStyle = hpPct > 0.4 ? '#4ade80' : '#f87171';
        ctx.fillRect(n.x - barW / 2, barY, barW * hpPct, barH);

        // Raid indicator badge
        if (n.isRaid) {
            ctx.fillStyle = '#ef4444';
            ctx.font = 'bold 9px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('RAID', n.x, barY - 4);
        }
    },

    // Draw Shards using coin.png
    drawShards(ctx, shards, time) {
        if (!shards || !shards.length) return;
        const coinImg = this.get('coin');

        ctx.save();
        for (let i = 0; i < shards.length; i++) {
            const s = shards[i];
            const bob = Math.sin(time * 5 + i) * 3;
            const rot = time * 3 + i;

            ctx.save();
            ctx.translate(s.x, s.y + bob);

            // Subtle pulsing golden glow
            ctx.shadowColor = '#fbbf24';
            ctx.shadowBlur = 8;

            if (coinImg && coinImg.complete && coinImg.naturalWidth > 0) {
                ctx.rotate(rot);
                ctx.drawImage(coinImg, -8, -8, 16, 16);
            } else {
                ctx.rotate(rot);
                ctx.fillStyle = '#fde047';
                ctx.beginPath();
                ctx.moveTo(0, -6);
                ctx.lineTo(5, 0);
                ctx.lineTo(0, 6);
                ctx.lineTo(-5, 0);
                ctx.closePath();
                ctx.fill();
            }

            ctx.restore();
        }
        ctx.restore();
    },

    // Draw Nexus Core using dedicated nexus_pillar.png crystal column
    drawNexus(ctx, nexus, time) {
        if (!nexus || typeof nexus.x !== 'number') return;
        const img = this.get('nexus_pillar') || this.get('nexus_core');

        ctx.save();
        ctx.translate(nexus.x, nexus.y);

        const r = nexus.radius;
        const hpPct = Math.max(0, nexus.hp / nexus.maxHp);

        // Ground shadow (scaled to match tower scale, slightly larger)
        ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
        ctx.beginPath();
        ctx.ellipse(0, r * 0.35, r + 5, (r + 5) * 0.45, 0, 0, Math.PI * 2);
        ctx.fill();

        // Rotating outer holographic shield ring
        ctx.save();
        ctx.rotate(time * 0.8);
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.65)';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Tech circular base dais
        ctx.fillStyle = '#083344';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0e7490';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Inner glowing reactor pulse on base
        const coreGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.8);
        const pulse = 0.5 + 0.3 * Math.sin(time * 3);
        coreGlow.addColorStop(0, `rgba(165, 243, 252, ${pulse})`);
        coreGlow.addColorStop(0.5, `rgba(6, 182, 212, ${pulse * 0.6})`);
        coreGlow.addColorStop(1, 'rgba(8, 51, 68, 0)');
        ctx.fillStyle = coreGlow;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.8, 0, Math.PI * 2);
        ctx.fill();

        // Draw Crystal Pillar Sprite (scaled to match tower scale, slightly taller)
        if (img && img.complete && img.naturalWidth > 0) {
            if (this.images.nexus_pillar && img === this.images.nexus_pillar) {
                // Crystal column standing on the base dais (dw=17, dh~66px)
                const dw = 17;
                const dh = Math.round(dw * (img.naturalHeight / img.naturalWidth));
                const baseY = 6; // Anchor at dais
                ctx.drawImage(img, -dw / 2, baseY - dh, dw, dh);

                // Glowing blue diamond flare at top of crystal pillar
                const diamondY = baseY - dh + 9;
                const flareRad = 10 + 3 * Math.sin(time * 3);
                const flare = ctx.createRadialGradient(0, diamondY, 1, 0, diamondY, flareRad);
                flare.addColorStop(0, 'rgba(224, 242, 254, 0.95)');
                flare.addColorStop(0.35, 'rgba(56, 189, 248, 0.7)');
                flare.addColorStop(1, 'rgba(14, 116, 144, 0)');
                ctx.fillStyle = flare;
                ctx.beginPath();
                ctx.arc(0, diamondY, flareRad, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.save();
                ctx.beginPath();
                ctx.arc(0, 0, r, 0, Math.PI * 2);
                ctx.clip();
                const dw = (r * 2.2);
                const dh = (r * 2.2) * (img.naturalHeight / img.naturalWidth);
                ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
                ctx.restore();
            }
        }

        // Health Gauge Arc (perimeter)
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r + 2, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpPct);
        ctx.stroke();

        // Core label badge
        ctx.fillStyle = 'rgba(8, 51, 68, 0.85)';
        ctx.fillRect(-17, 10, 34, 12);
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 1;
        ctx.strokeRect(-17, 10, 34, 12);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 8px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('NEXUS', 0, 16);

        ctx.restore();
    },

    // Draw Enemy Towers & Bases (Outpost: Caterpillar, Barracks: Beetle, Generator: Wasp)
    drawBases(ctx, bases, time) {
        if (!bases || !bases.length) return;

        for (let i = 0; i < bases.length; i++) {
            const b = bases[i];
            if (b.dead) continue;

            ctx.save();
            ctx.translate(b.x, b.y);

            const half = b.size / 2;

            if (b.type === 'O') {
                // OUTPOST: Gold Armored Caterpillar / Larva Mech
                const img = this.get('tower_outpost') || this.get('base_outpost');

                // Ground shadow
                ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
                ctx.beginPath();
                ctx.ellipse(0, 16, 36, 14, 0, 0, Math.PI * 2);
                ctx.fill();

                // Tech base glow
                const glow = 0.4 + 0.2 * Math.sin(time * 2 + i);
                ctx.fillStyle = `rgba(245, 158, 11, ${glow * 0.3})`;
                ctx.beginPath();
                ctx.arc(0, 0, half + 4, 0, Math.PI * 2);
                ctx.fill();

                if (img && img.complete && img.naturalWidth > 0) {
                    const dw = 68;
                    const dh = dw * (img.naturalHeight / img.naturalWidth);
                    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
                }

                // Rotating radar sweep beam from scanner head
                const radarAngle = time * 2.5;
                ctx.strokeStyle = 'rgba(245, 158, 11, 0.7)';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(10, 0);
                ctx.lineTo(10 + Math.cos(radarAngle) * 26, Math.sin(radarAngle) * 26);
                ctx.stroke();

            } else if (b.type === 'B') {
                // BARRACKS: Purple/Red Armored Stag Beetle Mech
                const img = this.get('tower_barracks') || this.get('base_barracks');

                // Ground shadow
                ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
                ctx.beginPath();
                ctx.ellipse(0, 16, 36, 14, 0, 0, Math.PI * 2);
                ctx.fill();

                // Pulsing red combat glow
                const glow = 0.5 + 0.3 * Math.sin(time * 3 + i);
                ctx.fillStyle = `rgba(239, 68, 68, ${glow * 0.3})`;
                ctx.beginPath();
                ctx.arc(0, 0, half + 4, 0, Math.PI * 2);
                ctx.fill();

                if (img && img.complete && img.naturalWidth > 0) {
                    const dw = 68;
                    const dh = dw * (img.naturalHeight / img.naturalWidth);
                    ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
                }

                // Pulsing red energy core
                ctx.fillStyle = `rgba(239, 68, 68, ${glow})`;
                ctx.beginPath();
                ctx.arc(0, 0, 6, 0, Math.PI * 2);
                ctx.fill();

            } else if (b.type === 'G') {
                // GENERATOR: Cyber Wasp / Hornet Mech
                const img = this.get('tower_generator') || this.get('base_generator');

                // Flying hover animation
                const hoverY = Math.sin(time * 3 + (b.pulsePhase || 0)) * 3.5;
                const shadowScale = 1 - hoverY * 0.04;

                // Ground shadow under hovering wasp
                ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
                ctx.beginPath();
                ctx.ellipse(0, 22, 32 * shadowScale, 12 * shadowScale, 0, 0, Math.PI * 2);
                ctx.fill();

                // Cyan force field pulse
                const pulse = 0.4 + 0.25 * Math.sin(time * 2.5);
                ctx.fillStyle = `rgba(6, 182, 212, ${pulse * 0.35})`;
                ctx.beginPath();
                ctx.arc(0, hoverY, half + 8, 0, Math.PI * 2);
                ctx.fill();

                if (img && img.complete && img.naturalWidth > 0) {
                    const dw = 62;
                    const dh = dw * (img.naturalHeight / img.naturalWidth);
                    ctx.drawImage(img, -dw / 2, -dh / 2 + hoverY, dw, dh);
                }

                // Rotating energy coils around generator
                ctx.save();
                ctx.translate(0, hoverY);
                ctx.rotate(time * 1.8);
                ctx.strokeStyle = 'rgba(103, 232, 249, 0.85)';
                ctx.lineWidth = 1.5;
                ctx.setLineDash([8, 6]);
                ctx.beginPath();
                ctx.arc(0, 0, half + 2, 0, Math.PI * 2);
                ctx.stroke();
                ctx.restore();
            }

            // Overhead Health Bar
            const barW = b.size + 12;
            const barH = 5;
            const barY = -half - 18;
            const hpPct = Math.max(0, b.hp / b.maxHp);

            // Bar background
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.fillRect(-barW / 2, barY, barW, barH);
            // Health fill
            ctx.fillStyle = b.color;
            ctx.fillRect(-barW / 2, barY, barW * hpPct, barH);
            // Border
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1;
            ctx.strokeRect(-barW / 2, barY, barW, barH);

            // Type Label Pill Badge (e.g. [O] OUTPOST)
            const label = b.type;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.fillRect(-10, barY - 13, 20, 12);
            ctx.strokeStyle = b.color;
            ctx.lineWidth = 1;
            ctx.strokeRect(-10, barY - 13, 20, 12);

            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 9px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(label, 0, barY - 7);

            ctx.restore();
        }
    }
};
