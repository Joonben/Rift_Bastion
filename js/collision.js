// ===== RIFT BASTION — Collision System =====

const Collision = {
    // Utility functions
    distance(a, b) {
        return Math.hypot(a.x - b.x, a.y - b.y);
    },

    clamp(v, min, max) {
        return Math.max(min, Math.min(max, v));
    },

    // Check if point is inside any wall (with optional radius buffer)
    pointInWall(x, y, walls, r = 0) {
        if (!walls || !walls.length) return false;
        for (let i = 0; i < walls.length; i++) {
            const w = walls[i];
            if (w.dead) continue;
            if (x > w.x - r && x < w.x + w.w + r && y > w.y - r && y < w.y + w.h + r) {
                return true;
            }
        }
        return false;
    },

    // Swept projectile collision: segment from previous to current position vs AABB.
    segmentIntersectsAABB(x1, y1, x2, y2, rx, ry, rw, rh) {
        let tMin = 0, tMax = 1;
        const dx = x2 - x1, dy = y2 - y1;
        const clip = (p, q) => {
            if (Math.abs(p) < 1e-9) return q >= 0;
            const r = q / p;
            if (p < 0) { if (r > tMax) return false; if (r > tMin) tMin = r; }
            else { if (r < tMin) return false; if (r < tMax) tMax = r; }
            return true;
        };
        return clip(-dx, x1 - rx) && clip(dx, rx + rw - x1) &&
               clip(-dy, y1 - ry) && clip(dy, ry + rh - y1) && tMin <= tMax;
    },

    firstWallOnSegment(x1, y1, x2, y2, walls, radius = 0) {
        if (!walls) return null;
        for (const wall of walls) {
            if (wall.dead) continue;
            if (this.segmentIntersectsAABB(x1, y1, x2, y2,
                wall.x - radius, wall.y - radius,
                wall.w + radius * 2, wall.h + radius * 2)) return wall;
        }
        return null;
    },

    // Line of sight check - sample points along line
    lineOfSight(a, b, walls) {
        const d = this.distance(a, b);
        const steps = Math.ceil(d / 10);
        for (let i = 1; i < steps; i++) {
            const t = i / steps;
            const px = a.x + (b.x - a.x) * t;
            const py = a.y + (b.y - a.y) * t;
            if (this.pointInWall(px, py, walls)) return false;
        }
        return true;
    },

    // Slide entity along walls (resolve penetration)
    slideResolve(entity, radius, walls) {
        if (!walls || !walls.length) return;
        for (const w of walls) {
            if (w.dead) continue;
            const cx = this.clamp(entity.x, w.x, w.x + w.w);
            const cy = this.clamp(entity.y, w.y, w.y + w.h);
            const dx = entity.x - cx;
            const dy = entity.y - cy;
            const d = Math.hypot(dx, dy);
            if (d < radius) {
                if (d > 0) {
                    entity.x = cx + dx / d * radius;
                    entity.y = cy + dy / d * radius;
                } else {
                    entity.x += radius;
                }
            }
        }
        // Clamp to arena bounds
        entity.x = this.clamp(entity.x, radius, CONFIG.WIDTH - radius);
        entity.y = this.clamp(entity.y, radius, CONFIG.HEIGHT - radius);
    },

    // Circle vs circle
    circleCollision(ax, ay, ar, bx, by, br) {
        return Math.hypot(ax - bx, ay - by) < ar + br;
    },

    // Circle vs rectangle
    circleRectCollision(cx, cy, cr, rx, ry, rw, rh) {
        const nearX = this.clamp(cx, rx, rx + rw);
        const nearY = this.clamp(cy, ry, ry + rh);
        return Math.hypot(cx - nearX, cy - nearY) < cr;
    },

    // Point vs circle
    pointInCircle(px, py, cx, cy, cr) {
        return Math.hypot(px - cx, py - cy) < cr;
    }
};
