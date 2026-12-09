// ===== RIFT BASTION — Canvas 2D Game Renderer =====

const Renderer = {
    canvas: null,
    ctx: null,
    bgCanvas: null,
    time: 0,
    _level: 1,
    fps: 60,

    init(canvas) {
        this.canvas = canvas;
        this.ctx = null;
        try {
            this.ctx = canvas.getContext('2d');
        } catch (err) {
            console.error('[Renderer] Canvas 2D context initialization failed:', err);
        }
        if (!this.ctx) throw new Error('Browser tidak menyediakan CanvasRenderingContext2D. Coba browser yang mendukung HTML5 Canvas.');
        this.setLevel(1);
        this.time = 0;
    },

    setLevel(level) {
        this._level = level;
        if (typeof Sprites !== 'undefined' && Sprites.loaded) {
            this.bgCanvas = Sprites.createBackground(level);
        } else {
            this.bgCanvas = World.createBackground();
        }
    },

    // Main render call
    render(gameState, dt) {
        this.time += dt;
        if (dt > 0) this.fps += ((1 / dt) - this.fps) * 0.08;
        const ctx = this.ctx;
        const W = CONFIG.WIDTH;
        const H = CONFIG.HEIGHT;
        const useSpr = typeof Sprites !== 'undefined' && Sprites.loaded;

        ctx.save();

        // 1. Screen Shake translation
        const shake = Effects.getShakeOffset();
        ctx.translate(shake.x, shake.y);

        // 2. Background
        if (this.bgCanvas) {
            ctx.drawImage(this.bgCanvas, 0, 0);
        } else {
            ctx.fillStyle = CONFIG.COLORS.BG_DARK;
            ctx.fillRect(0, 0, W, H);
        }

        // 3. Environment & Walls
        if (gameState.walls && gameState.walls.length) {
            // Procedural wall materials keep brick/steel/laser gameplay states readable.
            this.drawWalls(ctx, gameState.walls);
        }

        // 4. Forcefield / Shield connections
        if (Bases.list && Bases.list.length) {
            this.drawGeneratorShields(ctx, Bases.list);
        }

        // 5. Bases
        if (Bases.list && Bases.list.length) {
            if (useSpr) {
                Sprites.drawBases(ctx, Bases.list, this.time);
            } else {
                this.drawBases(ctx, Bases.list);
            }
            this.drawBasePrimitives(ctx, Bases.list);
        }

        // 6. Nexus Core
        if (Bases.nexus && typeof Bases.nexus.x === 'number') {
            if (useSpr) {
                Sprites.drawNexus(ctx, Bases.nexus, this.time);
            } else {
                this.drawNexus(ctx, Bases.nexus);
            }
            // Canvas primitives are layered over the bitmap/vector sprite in every rendering mode.
            this.drawNexusPrimitives(ctx, Bases.nexus);
        }

        // 7. Shard Pickups
        if (gameState.shardPickups && gameState.shardPickups.length) {
            if (useSpr) {
                Sprites.drawShards(ctx, gameState.shardPickups, this.time);
            } else {
                this.drawShards(ctx, gameState.shardPickups);
            }
        }

        // 8. Enemy NPCs
        if (Enemies.list && Enemies.list.length && gameState.player) {
            if (useSpr) {
                for (let i = 0; i < Enemies.list.length; i++) {
                    const n = Enemies.list[i];
                    if (!n.dead) {
                        Sprites.drawEnemy(ctx, n, gameState.player, this.time);
                    }
                }
            } else {
                this.drawEnemies(ctx, Enemies.list, gameState.player, gameState.debug);
            }
        }

        // 9. Player
        if (gameState.player && typeof gameState.player.x === 'number') {
            if (useSpr) {
                Sprites.drawPlayer(ctx, gameState.player, this.time);
            } else {
                this.drawPlayer(ctx, gameState.player);
            }
        }

        // 10. Bullets & Projectiles (Additive blending for glow)
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        this.drawBullets(ctx, Weapons.playerBullets || [], Weapons.enemyBullets || []);
        // Particles
        Effects.drawParticles(ctx);
        ctx.restore();

        // 11. Floating Damage Numbers & Combat Text
        Effects.drawFloatingTexts(ctx);

        // 12. Debug Mode Overlay
        if (gameState.debug) {
            this.drawDebugOverlay(ctx, Enemies.list, gameState.player, Bases.nexus);
        }

        ctx.restore();
    },

    // =============================================
    // FALLBACK PROCEDURAL DRAWING (when sprites fail to load)
    // =============================================



    // Procedural brackets and scan rings around every base, even when bitmap sprites load.
    drawBasePrimitives(ctx, bases) {
        for (const base of bases) {
            if (base.dead) continue;
            const r = base.size * 0.62;
            const pulse = 0.5 + 0.5 * Math.sin(this.time * 2.4 + (base.pulsePhase || 0));
            ctx.save();
            ctx.translate(base.x, base.y);
            ctx.strokeStyle = base.type === 'G' ? `rgba(103,232,249,${0.5 + pulse * 0.35})` : `rgba(251,191,36,${0.45 + pulse * 0.3})`;
            ctx.lineWidth = 1.5;
            ctx.setLineDash([5, 5]);
            ctx.beginPath();
            ctx.arc(0, 0, r + 7 + pulse * 3, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
            const c = r + 13;
            for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
                ctx.beginPath();
                ctx.moveTo(sx * c, sy * (c - 10));
                ctx.lineTo(sx * c, sy * c);
                ctx.lineTo(sx * (c - 10), sy * c);
                ctx.stroke();
            }
            ctx.restore();
        }
    },

    // Always-visible procedural details: deliberately independent from loaded sprites.
    drawNexusPrimitives(ctx, nexus) {
        const pulse = 0.5 + 0.5 * Math.sin(this.time * 3.2);
        ctx.save();
        ctx.translate(nexus.x, nexus.y);
        ctx.rotate(this.time * 0.22);
        ctx.strokeStyle = `rgba(103, 232, 249, ${0.48 + pulse * 0.35})`;
        ctx.lineWidth = 2;
        ctx.setLineDash([7, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, nexus.radius + 8 + pulse * 2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
            const a = i * Math.PI / 4;
            const r1 = nexus.radius + 12;
            const r2 = nexus.radius + 19;
            ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1);
            ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2);
        }
        ctx.stroke();
        const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, nexus.radius + 24);
        glow.addColorStop(0, 'rgba(34,211,238,0.18)');
        glow.addColorStop(1, 'rgba(34,211,238,0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, nexus.radius + 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    },

    // Draw sci-fi metallic barricades / walls
    drawWalls(ctx, walls) {
        if (!walls || !walls.length) return;
        for (let i = 0; i < walls.length; i++) {
            const w = walls[i];

            // If wall is moving, draw guide tracks
            if (w.isMoving && typeof w.minY === 'number') {
                ctx.save();
                ctx.strokeStyle = 'rgba(34, 211, 238, 0.25)';
                ctx.lineWidth = 2;
                ctx.setLineDash([4, 6]);
                ctx.beginPath();
                ctx.moveTo(w.x + w.w / 2, w.minY);
                ctx.lineTo(w.x + w.w / 2, w.maxY + w.h);
                ctx.stroke();
                ctx.restore();
            }

            if (w.dead) continue;
            if (w.kind === 'laser') {
                const pulse = 0.45 + 0.45 * (0.5 + 0.5 * Math.sin(this.time * 6 + (w.phase || 0)));
                ctx.save();
                ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
                ctx.fillRect(w.x - 5, w.y, w.w + 10, w.h);
                ctx.fillStyle = `rgba(248, 113, 113, ${pulse * 0.35})`;
                ctx.fillRect(w.x + w.w / 2 - 7, w.y, 14, w.h);
                ctx.shadowColor = '#fb7185';
                ctx.shadowBlur = 18;
                ctx.strokeStyle = `rgba(251, 113, 133, ${pulse})`;
                ctx.lineWidth = 3;
                ctx.beginPath(); ctx.moveTo(w.x + w.w / 2, w.y); ctx.lineTo(w.x + w.w / 2, w.y + w.h); ctx.stroke();
                ctx.restore();
                continue;
            }

            // Outer drop shadow / ambient occlusion
            ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
            ctx.fillRect(w.x + 3, w.y + 3, w.w, w.h);

            // Wall body
            const wallGrad = ctx.createLinearGradient(w.x, w.y, w.x + w.w, w.y);
            if (w.kind === 'brick') {
                wallGrad.addColorStop(0, '#7c2d12');
                wallGrad.addColorStop(0.5, '#c2410c');
                wallGrad.addColorStop(1, '#431407');
            } else {
                wallGrad.addColorStop(0, '#1e293b');
                wallGrad.addColorStop(0.5, '#334155');
                wallGrad.addColorStop(1, '#0f172a');
            }
            ctx.fillStyle = wallGrad;
            ctx.fillRect(w.x, w.y, w.w, w.h);

            // Border seam
            ctx.strokeStyle = w.isMoving ? '#38bdf8' : (w.kind === 'brick' ? '#fb923c' : '#94a3b8');
            ctx.lineWidth = 1;
            ctx.strokeRect(w.x + 0.5, w.y + 0.5, w.w - 1, w.h - 1);

            // Tech core stripes
            ctx.fillStyle = w.kind === 'brick' ? 'rgba(254, 215, 170, 0.45)' : 'rgba(34, 211, 238, 0.35)';
            const stripeGap = 20;
            for (let sy = w.y + 6; sy < w.y + w.h - 6; sy += stripeGap) {
                ctx.fillRect(w.x + 4, sy, w.w - 8, 2);
            }
        }
    },

    // Draw Generator Shield Links & Bubble
    drawGeneratorShields(ctx, bases) {
        const generators = bases.filter(b => b.type === 'G' && !b.dead);
        if (!generators.length) return;

        ctx.save();
        for (const gen of generators) {
            // Procedural hexagonal forcefield dome around the generator.
            const domeR = gen.size * 0.92;
            const domePulse = 0.16 + 0.10 * (0.5 + 0.5 * Math.sin(this.time * 3 + (gen.pulsePhase || 0)));
            ctx.save();
            ctx.translate(gen.x, gen.y);
            ctx.fillStyle = `rgba(34, 211, 238, ${domePulse * 0.28})`;
            ctx.strokeStyle = `rgba(103, 232, 249, ${domePulse + 0.18})`;
            ctx.lineWidth = 1.2;
            ctx.beginPath(); ctx.arc(0, 0, domeR, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
            for (let row = 0; row < 4; row++) {
                const yy = -domeR + row * (domeR * 0.48);
                const half = Math.sqrt(Math.max(0, domeR * domeR - yy * yy));
                ctx.beginPath(); ctx.moveTo(-half, yy); ctx.lineTo(half, yy); ctx.stroke();
            }
            for (let col = -2; col <= 2; col++) {
                ctx.beginPath();
                ctx.moveTo(col * 15, -domeR);
                ctx.lineTo(col * 22, 0);
                ctx.lineTo(col * 15, domeR * 0.15);
                ctx.stroke();
            }
            ctx.restore();
            for (const base of bases) {
                if (base === gen || base.dead) continue;
                const d = Collision.distance(gen, base);
                if (d < CONFIG.BASES.G.shieldRadius) {
                    // Pulsing shield tether beam
                    const alpha = 0.25 + 0.15 * Math.sin(this.time * 4 + d);
                    ctx.strokeStyle = `rgba(34, 211, 238, ${alpha})`;
                    ctx.lineWidth = 2;
                    ctx.setLineDash([8, 6]);
                    ctx.lineDashOffset = -this.time * 24;
                    ctx.beginPath();
                    ctx.moveTo(gen.x, gen.y);
                    ctx.lineTo(base.x, base.y);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    // Shield bubble around protected base
                    ctx.strokeStyle = `rgba(34, 211, 238, ${0.4 + 0.2 * Math.sin(this.time * 5)})`;
                    ctx.lineWidth = 2;
                    ctx.beginPath();
                    ctx.arc(base.x, base.y, base.size / 2 + 10, 0, Math.PI * 2);
                    ctx.stroke();

                    ctx.fillStyle = 'rgba(34, 211, 238, 0.06)';
                    ctx.fill();
                }
            }
        }
        ctx.restore();
    },

    // Draw Bases (Outpost, Barracks, Generator) — PROCEDURAL FALLBACK
    drawBases(ctx, bases) {
        if (!bases || !bases.length) return;
        for (let i = 0; i < bases.length; i++) {
            const b = bases[i];
            if (b.dead) continue;

            ctx.save();
            ctx.translate(b.x, b.y);

            const half = b.size / 2;

            if (b.type === 'O') {
                ctx.fillStyle = '#1c1917';
                ctx.beginPath();
                ctx.moveTo(-half, -half / 2);
                ctx.lineTo(-half / 2, -half);
                ctx.lineTo(half / 2, -half);
                ctx.lineTo(half, -half / 2);
                ctx.lineTo(half, half / 2);
                ctx.lineTo(half / 2, half);
                ctx.lineTo(-half / 2, half);
                ctx.lineTo(-half, half / 2);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#f59e0b';
                ctx.lineWidth = 2;
                ctx.stroke();

                const radarAngle = this.time * 2.5;
                ctx.strokeStyle = 'rgba(245, 158, 11, 0.6)';
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(radarAngle) * (half - 2), Math.sin(radarAngle) * (half - 2));
                ctx.stroke();

                ctx.fillStyle = '#fbbf24';
                ctx.beginPath();
                ctx.arc(0, 0, 5, 0, Math.PI * 2);
                ctx.fill();

            } else if (b.type === 'B') {
                ctx.fillStyle = '#260707';
                ctx.fillRect(-half, -half, b.size, b.size);
                ctx.strokeStyle = '#ef4444';
                ctx.lineWidth = 2;
                ctx.strokeRect(-half, -half, b.size, b.size);

                ctx.strokeStyle = 'rgba(239, 68, 68, 0.4)';
                ctx.lineWidth = 1.5;
                ctx.beginPath();
                ctx.moveTo(-half + 6, -half); ctx.lineTo(half, half - 6);
                ctx.moveTo(-half, -half + 6); ctx.lineTo(half - 6, half);
                ctx.stroke();

                const glow = 0.5 + 0.4 * Math.sin(this.time * 3);
                ctx.fillStyle = `rgba(239, 68, 68, ${glow})`;
                ctx.beginPath();
                ctx.arc(0, 0, 8, 0, Math.PI * 2);
                ctx.fill();

            } else if (b.type === 'G') {
                ctx.fillStyle = '#042f2e';
                ctx.beginPath();
                for (let a = 0; a < 6; a++) {
                    const ang = a * Math.PI / 3;
                    const px = Math.cos(ang) * half;
                    const py = Math.sin(ang) * half;
                    if (a === 0) ctx.moveTo(px, py);
                    else ctx.lineTo(px, py);
                }
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#22d3ee';
                ctx.lineWidth = 2;
                ctx.stroke();

                ctx.save();
                ctx.rotate(this.time * 1.8);
                ctx.strokeStyle = 'rgba(103, 232, 249, 0.8)';
                ctx.lineWidth = 1.5;
                ctx.strokeRect(-8, -8, 16, 16);
                ctx.restore();

                ctx.fillStyle = '#67e8f9';
                ctx.beginPath();
                ctx.arc(0, 0, 6, 0, Math.PI * 2);
                ctx.fill();
            }

            // Base Type Label
            ctx.fillStyle = '#ffffff';
            ctx.font = 'bold 12px monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(b.type, 0, 0);

            // Overhead Health Bar
            const barW = b.size;
            const barH = 5;
            const barY = -half - 10;
            const hpPct = Math.max(0, b.hp / b.maxHp);

            ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
            ctx.fillRect(-barW / 2, barY, barW, barH);
            ctx.fillStyle = b.color;
            ctx.fillRect(-barW / 2, barY, barW * hpPct, barH);
            ctx.strokeStyle = '#334155';
            ctx.lineWidth = 1;
            ctx.strokeRect(-barW / 2, barY, barW, barH);

            ctx.restore();
        }
    },

    // Draw Nexus Core — PROCEDURAL FALLBACK
    drawNexus(ctx, nexus) {
        if (!nexus || typeof nexus.x !== 'number') return;
        ctx.save();
        ctx.translate(nexus.x, nexus.y);

        const r = nexus.radius;
        const hpPct = Math.max(0, nexus.hp / nexus.maxHp);

        ctx.save();
        ctx.rotate(this.time * 0.8);
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.5)';
        ctx.lineWidth = 2;
        ctx.setLineDash([16, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, r + 8, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#083344';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0e7490';
        ctx.lineWidth = 3;
        ctx.stroke();

        const coreGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.7);
        coreGlow.addColorStop(0, '#a5f3fc');
        coreGlow.addColorStop(0.5, '#06b6d4');
        coreGlow.addColorStop(1, '#083344');
        ctx.fillStyle = coreGlow;
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.7, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, r + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * hpPct);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('NEXUS', 0, 0);

        ctx.restore();
    },

    // Draw Shards — PROCEDURAL FALLBACK
    drawShards(ctx, shards) {
        if (!shards || !shards.length) return;
        ctx.save();
        for (let i = 0; i < shards.length; i++) {
            const s = shards[i];
            const bob = Math.sin(this.time * 5 + i) * 2;
            const rot = this.time * 3 + i;

            ctx.save();
            ctx.translate(s.x, s.y + bob);
            ctx.rotate(rot);

            ctx.fillStyle = '#fde047';
            ctx.beginPath();
            ctx.moveTo(0, -5);
            ctx.lineTo(4, 0);
            ctx.lineTo(0, 5);
            ctx.lineTo(-4, 0);
            ctx.closePath();
            ctx.fill();

            ctx.strokeStyle = '#eab308';
            ctx.lineWidth = 1;
            ctx.stroke();

            ctx.fillStyle = '#ffffff';
            ctx.fillRect(-1, -2, 2, 2);

            ctx.restore();
        }
        ctx.restore();
    },

    // Draw Enemy NPCs — PROCEDURAL FALLBACK
    drawEnemies(ctx, npcs, player, debug) {
        if (!npcs || !npcs.length || !player) return;
        for (let i = 0; i < npcs.length; i++) {
            const n = npcs[i];
            if (n.dead) continue;

            ctx.save();
            ctx.translate(n.x, n.y);

            let angle = Math.atan2(player.y - n.y, player.x - n.x);
            if (n.state === 'PATROL' && n.patrolTarget) {
                angle = Math.atan2(n.patrolTarget.y - n.y, n.patrolTarget.x - n.x);
            }
            ctx.rotate(angle);

            const isHit = n.hitFlash > 0;

            if (n.type === 'guard') {
                ctx.fillStyle = isHit ? '#ffffff' : '#1c1917';
                ctx.beginPath();
                ctx.arc(0, 0, n.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#f59e0b';
                ctx.lineWidth = 2;
                ctx.stroke();
                ctx.fillStyle = isHit ? '#ffffff' : '#78350f';
                ctx.fillRect(-6, -n.radius - 3, 10, 4);
                ctx.fillRect(-6, n.radius - 1, 10, 4);
                ctx.fillStyle = '#d97706';
                ctx.fillRect(n.radius - 2, -6, 8, 3);
                ctx.fillRect(n.radius - 2, 3, 8, 3);
                ctx.fillStyle = '#f59e0b';
                ctx.fillRect(2, -2, 4, 4);

            } else if (n.type === 'skirm') {
                ctx.fillStyle = isHit ? '#ffffff' : '#500724';
                ctx.beginPath();
                ctx.moveTo(n.radius + 4, 0);
                ctx.lineTo(-n.radius, -n.radius);
                ctx.lineTo(-n.radius / 2, 0);
                ctx.lineTo(-n.radius, n.radius);
                ctx.closePath();
                ctx.fill();
                ctx.strokeStyle = '#f472b6';
                ctx.lineWidth = 1.5;
                ctx.stroke();
                ctx.fillStyle = '#fb7185';
                ctx.beginPath();
                ctx.arc(-n.radius / 2, 0, 3, 0, Math.PI * 2);
                ctx.fill();

            } else if (n.type === 'sniper') {
                ctx.strokeStyle = isHit ? '#ffffff' : '#c084fc';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(n.radius + 12, 0);
                ctx.stroke();
                ctx.fillStyle = isHit ? '#ffffff' : '#2e1065';
                ctx.beginPath();
                ctx.arc(0, 0, n.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#a78bfa';
                ctx.lineWidth = 1.5;
                ctx.stroke();
                ctx.fillStyle = '#e9d5ff';
                ctx.beginPath();
                ctx.arc(4, 0, 3, 0, Math.PI * 2);
                ctx.fill();

            } else if (n.type === 'brute') {
                ctx.fillStyle = isHit ? '#ffffff' : '#450a0a';
                ctx.beginPath();
                ctx.arc(0, 0, n.radius, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#ef4444';
                ctx.lineWidth = 2.5;
                ctx.stroke();
                ctx.fillStyle = '#dc2626';
                ctx.beginPath();
                ctx.moveTo(n.radius - 2, -10);
                ctx.lineTo(n.radius + 8, -14);
                ctx.lineTo(n.radius + 4, -4);
                ctx.closePath();
                ctx.fill();
                ctx.beginPath();
                ctx.moveTo(n.radius - 2, 10);
                ctx.lineTo(n.radius + 8, 14);
                ctx.lineTo(n.radius + 4, 4);
                ctx.closePath();
                ctx.fill();
                ctx.fillStyle = '#f87171';
                ctx.fillRect(-8, -4, 6, 8);
            }

            ctx.restore();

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

            const hpPct = Math.max(0, n.hp / n.maxHp);
            const barW = Math.max(22, n.radius * 2);
            const barH = 3;
            const barY = n.y - n.radius - 7;

            ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
            ctx.fillRect(n.x - barW / 2, barY, barW, barH);
            ctx.fillStyle = hpPct > 0.4 ? '#4ade80' : '#f87171';
            ctx.fillRect(n.x - barW / 2, barY, barW * hpPct, barH);

            if (n.isRaid) {
                ctx.fillStyle = '#ef4444';
                ctx.font = 'bold 9px monospace';
                ctx.textAlign = 'center';
                ctx.fillText('RAID', n.x, barY - 4);
            }
        }
    },

    // Draw Player — PROCEDURAL FALLBACK
    drawPlayer(ctx, player) {
        if (!player || typeof player.x !== 'number') return;
        ctx.save();
        ctx.translate(player.x, player.y);

        if (player.invulnerable > 0) {
            const flicker = Math.sin(this.time * 30) > 0;
            if (flicker) {
                ctx.strokeStyle = 'rgba(103, 232, 249, 0.7)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, 0, player.radius + 6, 0, Math.PI * 2);
                ctx.stroke();
            }
        }

        ctx.rotate(player.angle);

        if (player.moving || player.dashTimer > 0) {
            const flameLen = (player.dashTimer > 0) ? 16 : (6 + Math.sin(this.time * 25) * 3);
            const flameGrad = ctx.createLinearGradient(-player.radius, 0, -player.radius - flameLen, 0);
            flameGrad.addColorStop(0, '#67e8f9');
            flameGrad.addColorStop(1, 'rgba(2, 132, 199, 0)');
            ctx.fillStyle = flameGrad;
            ctx.beginPath();
            ctx.moveTo(-player.radius, -4);
            ctx.lineTo(-player.radius - flameLen, 0);
            ctx.lineTo(-player.radius, 4);
            ctx.closePath();
            ctx.fill();
        }

        ctx.fillStyle = '#334155';
        ctx.fillRect(-6, -player.radius - 2, 10, 4);
        ctx.fillRect(-6, player.radius - 2, 10, 4);

        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        const wIdx = player.currentWeapon;
        if (wIdx === 0) {
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(player.radius - 2, -2.5, 12, 5);
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(player.radius + 6, -1.5, 4, 3);
        } else if (wIdx === 1) {
            ctx.fillStyle = '#2e1065';
            ctx.fillRect(player.radius - 2, -5, 10, 10);
            ctx.fillStyle = '#a78bfa';
            ctx.fillRect(player.radius + 6, -4, 4, 3);
            ctx.fillRect(player.radius + 6, 1, 4, 3);
        } else if (wIdx === 2) {
            ctx.fillStyle = '#451a03';
            ctx.fillRect(player.radius - 2, -2, 16, 4);
            ctx.strokeStyle = '#f59e0b';
            ctx.lineWidth = 1.5;
            ctx.strokeRect(player.radius + 2, -3, 12, 6);
        }

        ctx.fillStyle = '#67e8f9';
        ctx.fillRect(2, -2.5, 4, 5);

        ctx.fillStyle = (player.overclockTimer > 0) ? '#fde047' : '#0284c7';
        ctx.beginPath();
        ctx.arc(-4, 0, 3, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
    },

    // Draw all active bullets
    drawBullets(ctx, playerBullets, enemyBullets) {
        // Player Bullets
        for (let i = 0; i < playerBullets.length; i++) {
            const b = playerBullets[i];

            // Motion Trail
            if (b.trail && b.trail.length > 2) {
                ctx.strokeStyle = b.color;
                ctx.lineWidth = (b.weaponIndex === 2) ? 4 : 2;
                ctx.beginPath();
                ctx.moveTo(b.trail[0], b.trail[1]);
                for (let t = 2; t < b.trail.length; t += 2) {
                    ctx.lineTo(b.trail[t], b.trail[t + 1]);
                }
                ctx.stroke();
            }

            // Rail Lancer: layered vector beam and geometric muzzle/impact glint.
            if (b.weaponIndex === 2) {
                const tailX = b.trail && b.trail.length >= 2 ? b.trail[0] : b.prevX;
                const tailY = b.trail && b.trail.length >= 2 ? b.trail[1] : b.prevY;
                ctx.save();
                ctx.lineCap = 'round';
                ctx.strokeStyle = 'rgba(245, 158, 11, 0.28)';
                ctx.lineWidth = 10;
                ctx.beginPath(); ctx.moveTo(tailX, tailY); ctx.lineTo(b.x, b.y); ctx.stroke();
                ctx.strokeStyle = '#fde68a';
                ctx.lineWidth = 2;
                ctx.beginPath(); ctx.moveTo(tailX, tailY); ctx.lineTo(b.x, b.y); ctx.stroke();
                ctx.fillStyle = '#fff7ed';
                ctx.translate(b.x, b.y);
                ctx.rotate(Math.atan2(b.vy, b.vx));
                ctx.beginPath();
                ctx.moveTo(7, 0); ctx.lineTo(0, -5); ctx.lineTo(-7, 0); ctx.lineTo(0, 5);
                ctx.closePath(); ctx.fill();
                ctx.restore();
            }

            // Bullet Head
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            const rad = (b.weaponIndex === 2) ? 4.5 : 3;
            ctx.arc(b.x, b.y, rad, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = b.color;
            ctx.beginPath();
            ctx.arc(b.x, b.y, rad + 1.5, 0, Math.PI * 2);
            ctx.fill();
        }

        // Enemy Bullets
        for (let i = 0; i < enemyBullets.length; i++) {
            const b = enemyBullets[i];

            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.big ? 4 : 2.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = b.color;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.big ? 6 : 4, 0, Math.PI * 2);
            ctx.fill();
        }
    },

    // Minimap Tactical Radar rendering
    renderMinimap(minimapCanvas, player, nexus, bases, npcs) {
        if (!minimapCanvas) return;
        const mctx = minimapCanvas.getContext('2d');
        const mw = minimapCanvas.width;
        const mh = minimapCanvas.height;
        const scaleX = mw / CONFIG.WIDTH;
        const scaleY = mh / CONFIG.HEIGHT;

        // Background
        mctx.fillStyle = 'rgba(10, 14, 26, 0.9)';
        mctx.fillRect(0, 0, mw, mh);

        // Border
        mctx.strokeStyle = '#334155';
        mctx.lineWidth = 1;
        mctx.strokeRect(0, 0, mw, mh);

        // Radar sweep
        const sweepX = (this.time * 60) % mw;
        mctx.fillStyle = 'rgba(34, 211, 238, 0.08)';
        mctx.fillRect(sweepX - 8, 0, 8, mh);

        // Helper to plot entity
        const plot = (x, y, color, r = 2) => {
            mctx.fillStyle = color;
            mctx.beginPath();
            mctx.arc(x * scaleX, y * scaleY, r, 0, Math.PI * 2);
            mctx.fill();
        };

        // Nexus
        if (nexus && typeof nexus.x === 'number') {
            plot(nexus.x, nexus.y, CONFIG.COLORS.NEXUS_CYAN, 4);
        }

        // Bases
        if (bases && bases.length) {
            for (const b of bases) {
                if (!b.dead) plot(b.x, b.y, b.color, 3.5);
            }
        }

        // Enemies
        if (npcs && npcs.length) {
            for (const n of npcs) {
                if (!n.dead && n.config) plot(n.x, n.y, n.isRaid ? '#ef4444' : n.config.color, 1.8);
            }
        }

        // Player
        if (player && typeof player.x === 'number') {
            plot(player.x, player.y, '#ffffff', 2.5);
        }
    },

    // Debug Mode Overlay (F3): FSM, hitboxes, LOS and AI ranges.
    drawDebugOverlay(ctx, npcs, player, nexus) {
        ctx.save();
        ctx.font = '10px monospace';
        for (const n of npcs || []) {
            if (n.dead) continue;
            ctx.strokeStyle = 'rgba(250, 204, 21, 0.28)';
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.arc(n.x, n.y, n.config.senseRange, 0, Math.PI * 2); ctx.stroke();
            ctx.strokeStyle = 'rgba(96, 165, 250, 0.28)';
            ctx.beginPath(); ctx.arc(n.anchorX, n.anchorY, n.leash, 0, Math.PI * 2); ctx.stroke();

            // Enemy hitbox
            ctx.strokeStyle = '#fef08a';
            ctx.strokeRect(n.x - n.radius, n.y - n.radius, n.radius * 2, n.radius * 2);

            // Line of sight to player: green = visible, red = blocked/out of range.
            if (player) {
                const visible = Collision.lineOfSight(n, player, Game.walls) &&
                    Collision.distance(n, player) <= n.config.senseRange * Game.difficulty.aggroMult;
                ctx.strokeStyle = visible ? 'rgba(74, 222, 128, 0.85)' : 'rgba(248, 113, 113, 0.45)';
                ctx.setLineDash([5, 4]);
                ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(player.x, player.y); ctx.stroke();
                ctx.setLineDash([]);
            }
            const label = `${n.state} ${Math.ceil(n.hp)}/${Math.ceil(n.maxHp)}`;
            const labelW = ctx.measureText(label).width + 8;
            ctx.fillStyle = 'rgba(2, 6, 23, 0.82)';
            ctx.fillRect(n.x - labelW / 2, n.y + n.radius + 5, labelW, 14);
            ctx.fillStyle = '#e2e8f0';
            ctx.fillText(label, n.x - labelW / 2 + 4, n.y + n.radius + 15);
        }
        if (player) {
            ctx.strokeStyle = '#ffffff';
            ctx.strokeRect(player.x - player.radius, player.y - player.radius, player.radius * 2, player.radius * 2);
        }
        if (nexus) {
            ctx.strokeStyle = '#22d3ee';
            ctx.beginPath(); ctx.arc(nexus.x, nexus.y, nexus.radius, 0, Math.PI * 2); ctx.stroke();
        }
        ctx.fillStyle = '#f8fafc';
        ctx.fillText('F3 DEBUG: FSM / HITBOX / LINE OF SIGHT', 12, 18);
        ctx.fillStyle = this.fps >= 55 ? '#86efac' : '#fca5a5';
        ctx.fillText(`FPS: ${Math.round(this.fps)} / 60`, CONFIG.WIDTH - 105, 18);
        ctx.restore();
    }
};
