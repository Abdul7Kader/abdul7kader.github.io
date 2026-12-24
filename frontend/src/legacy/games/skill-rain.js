// Tech-Lab: „Skill-Regen“ – mit dem Korb Abduls echte Technologien fangen, Bugs ausweichen.
// Die fallenden Begriffe kommen aus dem Lebenslauf (Kenntnisse und KI-Kompetenzen).
import { TAU, clamp, lerp, rand, shuffle } from '../core/math.js';
import { t } from '../core/i18n.js';
import { W, H, FONT, rr, ell, txt, tall, grow } from './draw.js';

const SPAWN = { first: 0.4, badChance: 0.22, badAfter: 1.2, goldChance: 0.12, goldAfter: 2.5, minGap: 0.36, startGap: 0.68, faster: 0.02 };
const FALL = { min: 145, max: 185, gain: 9 };
const BASKET = { w: 104, fromBottom: 58, follow: 16, keyStep: 60, catchAbove: 24, catchBelow: 12, shown: 5 };
const POINTS = { skill: 1, gold: 5 };
const PILL = { h: 32, pad: 34, font: 15 };
const CLOSE_CALL_PX = 30;
const COLORS = ['#3a86ff', '#0e9f9a', '#7b5cff', '#e08600', '#e0457b', '#16a34a'];

export default {
    id: 'lab', icon: '🧺', color: '#16a34a', time: 15, stars: [8, 20, 34],
    controls: ['mouse', 'tap', 'arrows'],
    moon: [90, 100],   // nachts steht der Mond, wo tagsüber die Sonne ist
    resultParams: (g) => ({ n: g.caught ? g.caught.size : 0 }),
    bg(c) {   // Himmel, Sonne, Hügel und Wiese bewegen sich nicht
        const sky = c.createLinearGradient(0, 0, 0, H);
        sky.addColorStop(0, '#7cc8ff'); sky.addColorStop(1, '#e6f7ff');
        c.fillStyle = sky; c.fillRect(0, 0, W, H);
        c.fillStyle = 'rgba(255,236,170,0.45)'; ell(c, 90, 100, 50, 50); c.fill();
        c.fillStyle = '#ffe28a'; ell(c, 90, 100, 30, 30); c.fill();
        c.fillStyle = 'rgba(80,120,160,0.16)';   // Skyline in der Ferne
        for (let i = 0; i < 13; i++) { const h = 50 + ((i * 47) % 80); rr(c, i * 50 - 14, H - 60 - h, 40, h + 40, 5); c.fill(); }
        c.fillStyle = '#a7dc8b'; ell(c, 140, H + 30, 260, 90); c.fill(); ell(c, 480, H + 40, 280, 100); c.fill();
        c.fillStyle = '#7cc46b'; c.fillRect(0, H - 26, W, 26);
    },
    make(g, env) {
        const skills = shuffle(env.derived.skillTokens || []), gold = shuffle((env.data.aiSkills || []).map(a => a.name));
        const bk = { x: W / 2, tx: W / 2, y: H - BASKET.fromBottom, w: BASKET.w, wob: 0, squash: 0, lean: 0 };
        let items = [], spawnT = SPAWN.first, keyL = false, keyR = false, si = 0, gi = 0;
        const inBasket = [];
        const fallScale = Math.sqrt(tall()), size = grow();
        g.caught = new Set();
        function spawn() {
            const bad = g.t > SPAWN.badAfter && Math.random() < SPAWN.badChance;
            const isGold = !bad && gold.length && g.t > SPAWN.goldAfter && Math.random() < SPAWN.goldChance;
            const it = { y: -30, vy: (rand(FALL.min, FALL.max) + g.t * FALL.gain) * fallScale * g.pace, bad, gold: isGold, rot: rand(-0.12, 0.12), ph: Math.random() * TAU, w: 44 * size };
            if (!bad) {
                it.label = isGold ? gold[gi++ % gold.length] : skills.length ? skills[si % skills.length] : '★';
                it.col = isGold ? '#f59e0b' : COLORS[si++ % COLORS.length];
                g.c.font = `800 ${PILL.font}px ${FONT}`;
                it.w = (g.c.measureText(it.label).width + PILL.pad) * size;
            }
            it.x = rand(it.w / 2 + 14, W - it.w / 2 - 14);
            items.push(it);
        }
        function drawBasket(c) {
            c.save(); c.translate(bk.x, bk.y);
            c.rotate(bk.lean + (bk.wob > 0 ? Math.sin(bk.wob * 40) * 0.12 : 0));
            c.scale(1 + bk.squash * 0.08, 1 - bk.squash * 0.1);
            c.fillStyle = 'rgba(0,0,0,0.12)'; ell(c, 0, 34, bk.w / 2, 6); c.fill();
            // Gefangenes schaut oben aus dem Korb
            inBasket.forEach((col, i) => {
                c.save(); c.translate(-bk.w / 2 + 18 + i * 17, -14); c.rotate((i - 2) * 0.16);
                c.fillStyle = col; rr(c, -9, -11, 18, 26, 8); c.fill();
                c.fillStyle = 'rgba(255,255,255,0.45)'; rr(c, -5, -7, 10, 4, 2); c.fill(); c.restore();
            });
            c.fillStyle = '#c98b4f';
            c.beginPath(); c.moveTo(-bk.w / 2, -8); c.lineTo(bk.w / 2, -8); c.lineTo(bk.w / 2 - 12, 30); c.lineTo(-bk.w / 2 + 12, 30); c.closePath(); c.fill();
            c.strokeStyle = '#a86f3a'; c.lineWidth = 2;
            for (let y = 2; y < 30; y += 9) { c.beginPath(); c.moveTo(-bk.w / 2 + 4 + y * 0.3, y); c.lineTo(bk.w / 2 - 4 - y * 0.3, y); c.stroke(); }
            for (let x = -bk.w / 2 + 16; x < bk.w / 2 - 8; x += 14) { c.beginPath(); c.moveTo(x, -8); c.lineTo(x * 0.8, 30); c.stroke(); }
            c.fillStyle = '#8a5a2b'; rr(c, -bk.w / 2 - 4, -14, bk.w + 8, 10, 5); c.fill();
            c.restore();
        }
        function drawBug(c, x, y, ph) {
            c.save(); c.translate(x, y); c.rotate(Math.sin(ph) * 0.2); c.scale(size, size);
            c.fillStyle = 'rgba(255,95,109,0.22)'; ell(c, 0, 0, 27, 27); c.fill();
            c.strokeStyle = '#3b1020'; c.lineWidth = 3; c.lineCap = 'round';
            c.beginPath();
            [-9, 0, 9].forEach((dy, i) => { const k = Math.sin(ph * 5 + i) * 3; c.moveTo(-10, dy); c.lineTo(-20, dy + k); c.moveTo(10, dy); c.lineTo(20, dy - k); });
            c.moveTo(-4, -14); c.lineTo(-9, -22); c.moveTo(4, -14); c.lineTo(9, -22); c.stroke();
            c.fillStyle = '#e63950'; ell(c, 0, 2, 13, 16); c.fill();
            c.fillStyle = '#3b1020'; ell(c, 0, -13, 8, 6); c.fill(); c.fillRect(-1, -10, 2, 27);
            [[-6, -1], [6, 3], [-5, 9]].forEach(([dx, dy]) => { ell(c, dx, dy, 2.6, 2.6); c.fill(); });
            c.fillStyle = '#fff'; ell(c, -3, -14, 1.8, 1.8); c.fill(); ell(c, 3, -14, 1.8, 1.8); c.fill();
            c.restore();
        }
        function drawPill(c, it, x) {
            c.save(); c.translate(x, it.y); c.rotate(it.rot + Math.sin(it.ph) * 0.04); c.scale(size, size);
            const w = it.w / size;
            if (it.gold) { c.fillStyle = `rgba(255,209,102,${0.45 + Math.sin(g.now * 8) * 0.15})`; rr(c, -w / 2 - 7, -PILL.h / 2 - 7, w + 14, PILL.h + 14, 23); c.fill(); }
            c.fillStyle = 'rgba(10,30,60,0.16)'; rr(c, -w / 2 + 1, -PILL.h / 2 + 4, w, PILL.h, PILL.h / 2); c.fill();
            c.fillStyle = it.gold ? '#fff3cf' : '#fff'; rr(c, -w / 2, -PILL.h / 2, w, PILL.h, PILL.h / 2); c.fill();
            c.fillStyle = it.col; ell(c, -w / 2 + 15, 0, 6, 6); c.fill();
            txt(c, it.label, 9, 1, PILL.font, '#1b2a4a');
            c.restore();
        }
        return {
            update(dt) {
                const live = g.state === 'play';
                if (live) {
                    if (keyL || keyR) bk.tx = bk.x + ((keyR ? 1 : 0) - (keyL ? 1 : 0)) * BASKET.keyStep;
                    spawnT -= dt;
                    if (spawnT <= 0) { spawn(); spawnT = Math.max(SPAWN.minGap, SPAWN.startGap - g.t * SPAWN.faster) / g.pace; }
                } else bk.tx = W / 2 + Math.sin(g.now * 1.3) * 140;
                bk.tx = clamp(bk.tx, bk.w / 2 + 8, W - bk.w / 2 - 8);
                const prev = bk.x;
                bk.x = lerp(bk.x, bk.tx, Math.min(1, dt * BASKET.follow));
                bk.lean = clamp((bk.x - prev) * 0.02, -0.25, 0.25);
                bk.wob = Math.max(0, bk.wob - dt); bk.squash = Math.max(0, bk.squash - dt * 5);
                for (const it of items) {
                    it.y += it.vy * dt; it.ph += dt * 3;
                    if (!live || it.done) continue;
                    const dx = Math.abs(it.x - bk.x), reach = bk.w / 2 + (it.bad ? 4 : Math.min(26, it.w * 0.25));
                    if (it.y > bk.y - BASKET.catchAbove && it.y < bk.y + BASKET.catchBelow && dx < reach) {
                        it.done = true;
                        if (it.bad) {
                            bk.wob = 0.5; inBasket.pop(); g.miss(bk.x, bk.y - 50, t('games.lab.bug'));
                            g.burst(it.x, it.y, 18, ['#e63950', '#3b1020', '#ffb3bd'], 220, { size: 4, grav: 600 });
                        } else {
                            bk.squash = 1; g.caught.add(it.label);
                            inBasket.push(it.col); if (inBasket.length > BASKET.shown) inBasket.shift();
                            g.hit(it.gold ? POINTS.gold : POINTS.skill, it.x, it.y - 34, it.label, it.gold ? '#ffd166' : '#fff');
                            g.sfx(it.gold ? 'bonus' : 'coin');
                            if (it.gold) g.ring(it.x, it.y, '#ffd166', 54);
                            g.burst(it.x, it.y, it.gold ? 26 : 10, [it.col, '#fff', '#ffd166'], 200, { shape: 'star', size: 5, grav: 150 });
                        }
                    } else if (it.y > H + 20) {
                        it.done = true;
                        if (it.bad) { if (dx < reach + CLOSE_CALL_PX) { g.add(1, bk.x, bk.y - 50, t('games.lab.close'), '#7ee8fa'); } }
                        else if (g.combo > 0) g.miss(it.x, H - 20, '', true);
                    }
                }
                items = items.filter(it => !it.done && it.y < H + 40);
            },
            draw(c) {
                for (const it of items) { const x = it.x + Math.sin(it.ph) * 4; if (it.bad) drawBug(c, x, it.y, it.ph); else drawPill(c, it, x); }
                drawBasket(c);
                if (g.state === 'play' && g.t < 2.4) { c.globalAlpha = 1 - g.t / 2.4; txt(c, t('games.lab.hint'), W / 2, 100, 17, '#fff', 'center', 800, 5); c.globalAlpha = 1; }
            },
            down(p) { bk.tx = p.x; },
            move(p) { bk.tx = p.x; },
            key(k, down) {
                if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keyL = down; return true; }
                if (k === 'ArrowRight' || k === 'd' || k === 'D') { keyR = down; return true; }
            }
        };
    }
};
