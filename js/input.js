// ===== RIFT BASTION — Input System =====

const Input = {
    keys: {},
    keysPressed: {},
    mouse: { x: 480, y: 270, down: false, clicked: false },
    canvas: null,

    // Store bound listener references for cleanup
    _listeners: null,

    init(canvas) {
        this.canvas = canvas;
        this.keys = {};
        this.keysPressed = {};
        this.mouse = { x: 480, y: 270, down: false, clicked: false };

        // Codes that should prevent default to stop page scrolling
        const preventDefaultCodes = new Set([
            'Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'
        ]);

        // --- Keyboard ---
        const onKeyDown = (e) => {
            if (preventDefaultCodes.has(e.code)) {
                e.preventDefault();
            }
            if (!this.keys[e.code]) {
                this.keysPressed[e.code] = true;
            }
            this.keys[e.code] = true;
        };

        const onKeyUp = (e) => {
            if (preventDefaultCodes.has(e.code)) {
                e.preventDefault();
            }
            this.keys[e.code] = false;
        };

        // --- Pointer (mouse / touch) ---
        const onPointerMove = (e) => {
            this._updateMousePosition(e);
        };

        const onPointerDown = (e) => {
            if (e.button === 0) { // Left button
                this.mouse.down = true;
                this.mouse.clicked = true;
            }
            this._updateMousePosition(e);
        };

        const onPointerUp = (e) => {
            if (e.button === 0) {
                this.mouse.down = false;
            }
        };

        const onContextMenu = (e) => {
            e.preventDefault();
        };

        // Attach listeners
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);
        canvas.addEventListener('pointermove', onPointerMove);
        canvas.addEventListener('pointerdown', onPointerDown);
        window.addEventListener('pointerup', onPointerUp);
        canvas.addEventListener('contextmenu', onContextMenu);

        // Store references for cleanup
        this._listeners = {
            keydown: onKeyDown,
            keyup: onKeyUp,
            pointermove: onPointerMove,
            pointerdown: onPointerDown,
            pointerup: onPointerUp,
            contextmenu: onContextMenu
        };
    },

    /**
     * Convert client pointer coordinates to canvas-space coordinates,
     * accounting for CSS scaling. The game canvas is 960×540 but may
     * be displayed at any CSS size.
     */
    _updateMousePosition(e) {
        if (!this.canvas) return;
        const rect = this.canvas.getBoundingClientRect();
        const scaleX = this.canvas.width / rect.width;
        const scaleY = this.canvas.height / rect.height;
        this.mouse.x = (e.clientX - rect.left) * scaleX;
        this.mouse.y = (e.clientY - rect.top) * scaleY;
    },

    /**
     * Called once per frame (at the END of the game loop) to clear
     * one-shot states so they only register for a single frame.
     */
    update() {
        this.keysPressed = {};
        this.mouse.clicked = false;
    },

    /**
     * Remove all event listeners. Call when tearing down the game.
     */
    destroy() {
        if (!this._listeners) return;
        const l = this._listeners;
        window.removeEventListener('keydown', l.keydown);
        window.removeEventListener('keyup', l.keyup);
        if (this.canvas) {
            this.canvas.removeEventListener('pointermove', l.pointermove);
            this.canvas.removeEventListener('pointerdown', l.pointerdown);
            this.canvas.removeEventListener('contextmenu', l.contextmenu);
        }
        window.removeEventListener('pointerup', l.pointerup);
        this._listeners = null;
    },

    // -------------------------------------------------------
    // Helper methods
    // -------------------------------------------------------

    /** True while the key is physically held down. */
    isKeyHeld(code) {
        return !!this.keys[code];
    },

    /** True only on the frame the key was first pressed. */
    isKeyPressed(code) {
        return !!this.keysPressed[code];
    },

    /**
     * Returns a normalized movement vector from WASD / Arrow keys.
     * {x, y} where each component is in [-1, 1].
     * Returns {x:0, y:0} when no movement keys are held.
     */
    getMovementVector() {
        let x = 0;
        let y = 0;

        if (this.keys['KeyA'] || this.keys['ArrowLeft'])  x -= 1;
        if (this.keys['KeyD'] || this.keys['ArrowRight']) x += 1;
        if (this.keys['KeyW'] || this.keys['ArrowUp'])    y -= 1;
        if (this.keys['KeyS'] || this.keys['ArrowDown'])  y += 1;

        // Normalize diagonal movement
        if (x !== 0 && y !== 0) {
            const inv = 1 / Math.SQRT2; // ~0.7071
            x *= inv;
            y *= inv;
        }

        return { x, y };
    },

    /**
     * Returns the angle (radians) from the player's world position
     * to the current mouse position on the canvas.
     */
    getAimAngle(playerX, playerY) {
        return Math.atan2(this.mouse.y - playerY, this.mouse.x - playerX);
    },

    /** True while the shoot action is held (Space or left mouse). */
    isShootHeld() {
        return this.mouse.down || !!this.keys['Space'];
    },

    /** True only on the frame the shoot action started. */
    isShootPressed() {
        return this.mouse.clicked || !!this.keysPressed['Space'];
    },

    /** Dash — one-shot (Shift or F). */
    isDashPressed() {
        return !!this.keysPressed['ShiftLeft'] ||
               !!this.keysPressed['ShiftRight'] ||
               !!this.keysPressed['KeyF'];
    },

    /** Weapon switch — returns 1, 2, 3, or 0 if none pressed. */
    getWeaponSwitch() {
        if (this.keysPressed['Digit1']) return 1;
        if (this.keysPressed['Digit2']) return 2;
        if (this.keysPressed['Digit3']) return 3;
        return 0;
    },

    /** Pause toggle — one-shot (Escape). */
    isPausePressed() {
        return !!this.keysPressed['Escape'];
    },

    /** Restart — one-shot. */
    isRestartPressed() {
        return !!this.keysPressed['KeyR'];
    },

    /** Debug overlay toggle — one-shot. */
    isDebugPressed() {
        return !!this.keysPressed['F3'];
    },

    /** Forge / continue — one-shot. */
    isForgePressed() {
        return !!this.keysPressed['Enter'];
    },

    /** Back to menu — one-shot. */
    isBackPressed() {
        return !!this.keysPressed['Escape'];
    }
};
