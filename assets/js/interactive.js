// Brings the line drawing in snippets/interactive.php (the Rehearsal Room) to life.
// Every path is sampled into points. Each point is pushed by the pointer's movement
// and by clicks, and a spring pulls it back to where it was drawn.
const NARROW = "(max-width: 700px)";

// On a narrow screen the side shapes zoom in on their half of the canvas. This is layout,
// not motion, so it applies even when animation is off.
const fitNarrowScreens = () => {
    const query = window.matchMedia(NARROW);
    const shapes = [...document.querySelectorAll("svg[data-narrow-viewbox]")];
    const apply = () => shapes.forEach((svg) => {
        if (!svg.dataset.wideViewbox) svg.dataset.wideViewbox = svg.getAttribute("viewBox");
        svg.setAttribute("viewBox", query.matches ? svg.dataset.narrowViewbox : svg.dataset.wideViewbox);
    });
    apply();
    query.addEventListener("change", apply);
};

const handleInteractiveBackground = () => {
    const svgs = [...document.querySelectorAll("[data-interactive-bg], .interactive-svg")];
    if (!svgs.length) return;
    fitNarrowScreens();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    // Distances below are in screen pixels; the drawing itself is in its own units,
    // which the window scales (and, for some shapes, stretches), so each path's own
    // matrix converts between the two.
    const SPACING = 10;       // distance between points, in drawing units
    const REACH = 95;         // how far the pointer's influence fades out, in px (a soft bell)
    const DRAG = 0.07;        // how much of the pointer's movement a line picks up
    const PUSH = 0.08;        // how hard a moving pointer pushes lines out of its way
    const FOLLOW = 0.1;       // how quickly the pointer's speed is eased in and out
    const STIFFNESS = 0.012;  // pull back to the drawn position (lower = lazier)
    const COUPLING = 0.18;    // how strongly a point is held to its neighbours (higher = rounder bend)
    const DAMPING = 0.9;      // how fast the wobble dies out (higher = longer sway)
    const CLICK_REACH = 170;
    const CLICK_FORCE = 6;
    const MAX_SPEED = 16;     // caps a flick of the mouse (drawing units)

    // Straight shapes are written with M, L, H, V and Z only, so their corners are known
    // and every corner can be kept. Anything with a curve is sampled along its length.
    const vertices = (d) => {
        const tokens = d.match(/[MLHVZ]|-?\d*\.?\d+/gi) || [];
        const points = [];
        let x = 0, y = 0, start = null, command = "";
        for (let i = 0; i < tokens.length; i++) {
            const token = tokens[i];
            if (/[MLHVZ]/i.test(token)) {
                command = token.toUpperCase();
                if (command === "Z" && start) { x = start.x; y = start.y; points.push({ x, y }); }
                continue;
            }
            const value = parseFloat(token);
            if (command === "H") { x = value; }
            else if (command === "V") { y = value; }
            else { x = value; y = parseFloat(tokens[++i]); }
            if (command === "M" && !start) start = { x, y };
            points.push({ x, y });
            if (command === "M") command = "L";
        }
        return points;
    };

    const subdivide = (corners) => {
        const points = [];
        for (let i = 0; i < corners.length - 1; i++) {
            const a = corners[i];
            const b = corners[i + 1];
            const count = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / SPACING));
            for (let k = 0; k < count; k++) {
                points.push({
                    x: a.x + ((b.x - a.x) * k) / count,
                    y: a.y + ((b.y - a.y) * k) / count,
                    sharp: k === 0, // a real corner of the shape stays a corner
                });
            }
        }
        points.push({ ...corners[corners.length - 1], sharp: true });
        return points;
    };

    // Paths made of M, L, H, V, C and Z (absolute or relative) are turned into a fine
    // polyline here. The browser's getPointAtLength measures from the start of the path
    // on every call, which takes 100ms+ on the long drawings. Returns null for anything
    // else (arcs, quadratic curves), which then falls back to the browser.
    const CURVE_STEPS = 16;
    const flatten = (d) => {
        const tokens = d.match(/[a-z]|[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/gi) || [];
        const poly = [];
        let i = 0, cmd = "", x = 0, y = 0, sx = 0, sy = 0;
        const num = () => parseFloat(tokens[i++]);
        // jump: a new subpath starts here, so no length is counted to reach it
        const add = (px, py, jump = false) => poly.push({ x: px, y: py, jump });
        while (i < tokens.length) {
            const before = i;
            if (/[a-z]/i.test(tokens[i])) cmd = tokens[i++];
            const rel = cmd !== cmd.toUpperCase();
            const ox = rel ? x : 0, oy = rel ? y : 0;
            switch (cmd.toUpperCase()) {
                case "M":
                    x = ox + num(); y = oy + num(); sx = x; sy = y;
                    add(x, y, poly.length > 0);
                    cmd = rel ? "l" : "L"; // further pairs are lines
                    break;
                case "L": x = ox + num(); y = oy + num(); add(x, y); break;
                case "H": x = ox + num(); add(x, y); break;
                case "V": y = oy + num(); add(x, y); break;
                case "C": {
                    const x1 = ox + num(), y1 = oy + num();
                    const x2 = ox + num(), y2 = oy + num();
                    const ex = ox + num(), ey = oy + num();
                    for (let k = 1; k <= CURVE_STEPS; k++) {
                        const t = k / CURVE_STEPS, u = 1 - t;
                        const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, e = t * t * t;
                        add(a * x + b * x1 + c * x2 + e * ex, a * y + b * y1 + c * y2 + e * ey);
                    }
                    x = ex; y = ey;
                    break;
                }
                case "Z": x = sx; y = sy; add(x, y); break;
                default: return null;
            }
            if (i === before || Number.isNaN(x) || Number.isNaN(y)) return null;
        }
        return poly.length > 1 ? poly : null;
    };

    // Evenly spaced points along a polyline, like getPointAtLength would give.
    const resample = (poly) => {
        const acc = [0];
        for (let k = 1; k < poly.length; k++) {
            const a = poly[k - 1], b = poly[k];
            acc.push(acc[k - 1] + (b.jump ? 0 : Math.hypot(b.x - a.x, b.y - a.y)));
        }
        const length = acc[acc.length - 1];
        const count = Math.max(2, Math.ceil(length / SPACING) + 1);
        const points = [];
        let k = 1;
        for (let i = 0; i < count; i++) {
            const target = (length * i) / (count - 1);
            while (k < poly.length - 1 && acc[k] < target) k++;
            const seg = acc[k] - acc[k - 1];
            const t = seg ? (target - acc[k - 1]) / seg : 1;
            const a = poly[k - 1], b = poly[k];
            points.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
        }
        return points;
    };

    const sampleByLength = (path) => {
        const poly = flatten(path.getAttribute("d"));
        if (poly) return resample(poly);
        const length = path.getTotalLength();
        const count = Math.max(2, Math.ceil(length / SPACING) + 1);
        const points = [];
        for (let i = 0; i < count; i++) {
            const p = path.getPointAtLength((length * i) / (count - 1));
            points.push({ x: p.x, y: p.y });
        }
        return points;
    };

    const sample = (path) => {
        const d = path.getAttribute("d");
        const straight = !/[CSQTA]/i.test(d);
        const base = straight ? subdivide(vertices(d)) : sampleByLength(path);
        const points = base.map((p) => ({ x: p.x, y: p.y, sharp: Boolean(p.sharp), ox: 0, oy: 0, vx: 0, vy: 0 }));
        return { path, points, closed: /z\s*$/i.test(d) };
    };

    // Sampling is slow on long curves (getPointAtLength), so it is done a few paths at a
    // time while the browser is idle, instead of blocking the page while it loads.
    // Until a path is ready it simply isn't animated.
    const pending = svgs.flatMap((svg) => [...svg.querySelectorAll("path[data-move]")]);
    const lines = [];
    const whenIdle = window.requestIdleCallback
        || ((callback) => setTimeout(() => callback({ timeRemaining: () => 8 }), 16));

    // Between corners the line is a smooth curve: each point is a control point, and the
    // curve passes through the middle of every pair. Straight stretches stay straight.
    const draw = (line) => {
        const pts = line.points;
        const last = pts.length - 1;
        const at = (i) => [pts[i].x + pts[i].ox, pts[i].y + pts[i].oy];
        const fmt = ([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`;
        const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

        let d = `M${fmt(at(0))}`;
        let penAtNext = false; // a curve already ended on the point we're about to draw
        for (let i = 1; i <= last; i++) {
            const p = at(i);
            if (penAtNext) { penAtNext = false; continue; }
            if (pts[i].sharp || i === last) {
                d += `L${fmt(p)}`;
                continue;
            }
            const next = at(i + 1);
            const toNext = pts[i + 1].sharp || i + 1 === last;
            d += `Q${fmt(p)} ${fmt(toNext ? next : mid(p, next))}`;
            penAtNext = toNext;
        }
        line.path.setAttribute("d", line.closed ? `${d}Z` : d);
    };
    const prepare = (deadline) => {
        while (pending.length && deadline.timeRemaining() > 1) {
            const line = sample(pending.shift());
            draw(line);
            lines.push(line);
        }
        if (pending.length) whenIdle(prepare);
    };
    whenIdle(prepare);

    // The pointer in a path's own units, and how many pixels one of them is.
    const localTo = (path, clientX, clientY) => {
        const m = path.getScreenCTM();
        if (!m || !m.a || !m.d) return null;
        return { x: (clientX - m.e) / m.a, y: (clientY - m.f) / m.d, sx: m.a, sy: m.d };
    };

    let target = null;          // where the pointer is, in client px
    const raw = { x: 0, y: 0 }; // its movement since the last frame
    const speed = { x: 0, y: 0 }; // that movement, eased so it rises and fades smoothly
    let frame = null;

    const step = () => {
        frame = null;
        speed.x += (raw.x - speed.x) * FOLLOW;
        speed.y += (raw.y - speed.y) * FOLLOW;
        raw.x = raw.y = 0;
        const pace = Math.hypot(speed.x, speed.y);
        const sigma = REACH;
        let energy = pace * 10;

        lines.forEach((line) => {
            const pts = line.points;
            const at = target && pace > 0.02 ? localTo(line.path, target.x, target.y) : null;

            // Each point is drawn toward the average of its neighbours, so a push spreads
            // along the line as a wide, round bend instead of a kink.
            const pull = pts.map((p, i) => {
                const a = pts[i - 1] || p;
                const b = pts[i + 1] || p;
                return [((a.ox + b.ox) / 2 - p.ox) * COUPLING, ((a.oy + b.oy) / 2 - p.oy) * COUPLING];
            });

            pts.forEach((p, i) => {
                if (at) {
                    const dx = (p.x + p.ox - at.x) * at.sx;
                    const dy = (p.y + p.oy - at.y) * at.sy;
                    const dist = Math.hypot(dx, dy);
                    const falloff = Math.exp(-((dist / sigma) ** 2));
                    if (falloff > 0.01) {
                        const away = Math.min(pace, 12) * PUSH;
                        p.vx += (speed.x * DRAG + (dx / (dist || 1)) * away) * falloff / at.sx;
                        p.vy += (speed.y * DRAG + (dy / (dist || 1)) * away) * falloff / at.sy;
                    }
                }
                p.vx = (p.vx - p.ox * STIFFNESS + pull[i][0]) * DAMPING;
                p.vy = (p.vy - p.oy * STIFFNESS + pull[i][1]) * DAMPING;
                const v = Math.hypot(p.vx, p.vy);
                if (v > MAX_SPEED) {
                    p.vx *= MAX_SPEED / v;
                    p.vy *= MAX_SPEED / v;
                }
                p.ox += p.vx;
                p.oy += p.vy;
                energy += Math.abs(p.vx) + Math.abs(p.vy) + Math.abs(p.ox) * 0.2 + Math.abs(p.oy) * 0.2;
            });
            draw(line);
        });

        if (energy > 0.5) frame = requestAnimationFrame(step);
    };

    const wake = () => {
        if (frame === null) frame = requestAnimationFrame(step);
    };

    // Inside a tab, the lines only react while that tab is the open one.
    const room = svgs[0].closest(".section");
    const awake = () => !room || room.classList.contains("current");

    let last = null;
    window.addEventListener("pointermove", (e) => {
        if (!awake()) { last = null; target = null; return; }
        if (last) {
            // Several moves can land between two frames, so their movement adds up.
            raw.x += e.clientX - last.x;
            raw.y += e.clientY - last.y;
        }
        last = { x: e.clientX, y: e.clientY };
        target = last;
        wake();
    }, { passive: true });

    document.addEventListener("pointerleave", () => { last = null; target = null; });

    // A click sends a shock outward from the pointer.
    window.addEventListener("pointerdown", (e) => {
        if (!awake()) return;
        lines.forEach((line) => {
            const at = localTo(line.path, e.clientX, e.clientY);
            if (!at) return;
            line.points.forEach((p) => {
                const dx = (p.x - at.x) * at.sx;
                const dy = (p.y - at.y) * at.sy;
                const dist = Math.hypot(dx, dy);
                const force = Math.exp(-((dist / CLICK_REACH) ** 2)) * CLICK_FORCE;
                if (force < 0.05) return;
                p.vx += ((dx / (dist || 1)) * force) / at.sx;
                p.vy += ((dy / (dist || 1)) * force) / at.sy;
            });
        });
        wake();
    }, { passive: true });
};

document.addEventListener("DOMContentLoaded", handleInteractiveBackground);
