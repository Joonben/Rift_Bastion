// ===== RIFT BASTION — Main Entry Point =====

window.addEventListener('DOMContentLoaded', async () => {
    const canvas = document.getElementById('gameCanvas');
    if (!canvas) {
        console.error('Fatal: gameCanvas element not found!');
        return;
    }

    // Set canvas dimensions
    canvas.width = CONFIG.WIDTH;
    canvas.height = CONFIG.HEIGHT;

    // Responsive Canvas Aspect-Ratio Scaling
    function resizeCanvas() {
        const container = document.getElementById('game-container');
        if (!container) return;
        const windowWidth = window.innerWidth;
        const windowHeight = window.innerHeight;
        const targetRatio = CONFIG.WIDTH / CONFIG.HEIGHT;
        let w = windowWidth;
        let h = w / targetRatio;

        if (h > windowHeight) {
            h = windowHeight;
            w = h * targetRatio;
        }

        container.style.width = `${Math.floor(w)}px`;
        container.style.height = `${Math.floor(h)}px`;
    }

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    // Load all sprite assets before starting the game
    if (typeof Sprites !== 'undefined') {
        try {
            await Sprites.init();
            console.log('[Sprites] All sprite assets loaded successfully.');
        } catch (e) {
            console.warn('[Sprites] Asset loading failed, falling back to procedural rendering:', e);
        }
    }

    // Initialize Game Engine with an explicit Canvas fallback message.
    try {
        Game.init(canvas);
    } catch (err) {
        console.error('[Startup] Game initialization failed:', err);
        const message = document.createElement('div');
        message.setAttribute('role', 'alert');
        message.style.cssText = 'position:absolute;inset:0;display:grid;place-items:center;padding:32px;background:#090f1d;color:#fecaca;font:16px system-ui;text-align:center;z-index:9999';
        message.textContent = `Game tidak dapat dijalankan: ${err.message}. Gunakan browser modern yang mendukung HTML5 Canvas 2D.`;
        (document.getElementById('game-container') || document.body).appendChild(message);
        return;
    }

    // URL parameter support (e.g. ?level=3)
    const urlParams = new URLSearchParams(window.location.search);
    const startLvl = parseInt(urlParams.get('level'), 10);
    if (startLvl && startLvl >= 1 && startLvl <= CONFIG.MAX_LEVELS) {
        const diff = urlParams.get('diff') || 'Normal';
        Game.startNewGame(diff);
        Game.startLevel(startLvl);
    }

    // Fixed timestep game loop with accumulator
    const STEP = CONFIG.TIMESTEP;
    let accumulator = 0;
    let lastTime = performance.now();
    let fps = 60;

    function gameLoop(currentTime) {
        requestAnimationFrame(gameLoop);

        const elapsed = Math.min(0.1, (currentTime - lastTime) / 1000);
        lastTime = currentTime;

        if (elapsed > 0) {
            fps += (1 / elapsed - fps) * 0.05;
        }

        accumulator += elapsed;
        while (accumulator >= STEP) {
            Game.update(STEP);
            Input.update();
            accumulator -= STEP;
        }

        Game.render(elapsed);
    }

    requestAnimationFrame(gameLoop);
});
