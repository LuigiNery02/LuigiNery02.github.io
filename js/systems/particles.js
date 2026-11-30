const SETTINGS = {
    areaPerParticle: 12000,
    maxParticles: 200,
    minSize: 3,
    maxSize: 12,
    borderedFrom: 6,
    minAlpha: 0.35,
    maxAlpha: 0.8,
    fillColors: ["#ba1c1e", "#c41414", "#9c1a1a", "#7f0e0e"],
    borderColor: "#3f0a0b",
    drift: 0.15,
    repelRadius: 130,
    repelForce: 5,
    spring: 0.015,
    friction: 0.9
};

const canvas = document.createElement("canvas");
canvas.className = "background-particles";
canvas.setAttribute("aria-hidden", "true");
document.body.prepend(canvas);

const context = canvas.getContext("2d");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

let width = 0;
let height = 0;
let particles = [];
let animationId = null;
const pointer = { x: null, y: null };

function random(min, max) {
    return min + Math.random() * (max - min);
}

function createParticle() {
    const x = Math.random() * width;
    const y = Math.random() * height;
    const angle = Math.random() * Math.PI * 2;
    const speed = random(0.3, 1) * SETTINGS.drift;

    return {
        baseX: x,
        baseY: y,
        x,
        y,
        vx: 0,
        vy: 0,
        driftX: Math.cos(angle) * speed,
        driftY: Math.sin(angle) * speed,
        size: Math.round(random(SETTINGS.minSize, SETTINGS.maxSize)),
        color: SETTINGS.fillColors[Math.floor(Math.random() * SETTINGS.fillColors.length)],
        alpha: random(SETTINGS.minAlpha, SETTINGS.maxAlpha)
    };
}

function resize() {
    const previousWidth = width;
    const previousHeight = height;
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);

    width = window.innerWidth;
    height = window.innerHeight;

    canvas.width = Math.round(width * pixelRatio);
    canvas.height = Math.round(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    if (previousWidth > 0 && previousHeight > 0) {
        const scaleX = width / previousWidth;
        const scaleY = height / previousHeight;

        particles.forEach(particle => {
            particle.baseX *= scaleX;
            particle.baseY *= scaleY;
            particle.x *= scaleX;
            particle.y *= scaleY;
        });
    }

    const targetCount = Math.min(
        SETTINGS.maxParticles,
        Math.round((width * height) / SETTINGS.areaPerParticle)
    );

    while (particles.length < targetCount) {
        particles.push(createParticle());
    }

    particles.length = targetCount;

    if (reducedMotion.matches) {
        draw();
    }
}

function wrap(particle) {
    const margin = 10;
    let shiftX = 0;
    let shiftY = 0;

    if (particle.baseX < -margin) {
        shiftX = width + margin * 2;
    } else if (particle.baseX > width + margin) {
        shiftX = -(width + margin * 2);
    }

    if (particle.baseY < -margin) {
        shiftY = height + margin * 2;
    } else if (particle.baseY > height + margin) {
        shiftY = -(height + margin * 2);
    }

    particle.baseX += shiftX;
    particle.x += shiftX;
    particle.baseY += shiftY;
    particle.y += shiftY;
}

function update() {
    const radius = SETTINGS.repelRadius;

    particles.forEach(particle => {
        particle.baseX += particle.driftX;
        particle.baseY += particle.driftY;
        wrap(particle);

        particle.vx += (particle.baseX - particle.x) * SETTINGS.spring;
        particle.vy += (particle.baseY - particle.y) * SETTINGS.spring;

        if (pointer.x !== null) {
            const dx = particle.x - pointer.x;
            const dy = particle.y - pointer.y;
            const distance = Math.hypot(dx, dy);

            if (distance > 0 && distance < radius) {
                const force = (1 - distance / radius) * SETTINGS.repelForce;
                particle.vx += (dx / distance) * force;
                particle.vy += (dy / distance) * force;
            }
        }

        particle.vx *= SETTINGS.friction;
        particle.vy *= SETTINGS.friction;
        particle.x += particle.vx;
        particle.y += particle.vy;
    });
}

function draw() {
    context.clearRect(0, 0, width, height);

    particles.forEach(particle => {
        const size = particle.size;
        const x = Math.round(particle.x - size / 2);
        const y = Math.round(particle.y - size / 2);

        context.globalAlpha = particle.alpha;

        if (size >= SETTINGS.borderedFrom) {
            const border = Math.max(1, Math.round(size / 5));
            context.fillStyle = SETTINGS.borderColor;
            context.fillRect(x, y, size, size);
            context.fillStyle = particle.color;
            context.fillRect(x + border, y + border, size - border * 2, size - border * 2);
        } else {
            context.fillStyle = particle.color;
            context.fillRect(x, y, size, size);
        }
    });

    context.globalAlpha = 1;
}

function frame() {
    update();
    draw();
    animationId = requestAnimationFrame(frame);
}

function start() {
    if (animationId === null && !reducedMotion.matches) {
        animationId = requestAnimationFrame(frame);
    }
}

function stop() {
    if (animationId !== null) {
        cancelAnimationFrame(animationId);
        animationId = null;
    }
}

window.addEventListener("resize", resize);

window.addEventListener("pointermove", event => {
    pointer.x = event.clientX;
    pointer.y = event.clientY;
});

document.addEventListener("pointerleave", () => {
    pointer.x = null;
    pointer.y = null;
});

window.addEventListener("blur", () => {
    pointer.x = null;
    pointer.y = null;
});

reducedMotion.addEventListener("change", () => {
    if (reducedMotion.matches) {
        stop();
        draw();
    } else {
        start();
    }
});

resize();
start();
