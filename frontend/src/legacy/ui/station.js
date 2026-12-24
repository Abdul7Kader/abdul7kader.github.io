// Stations-Dialog: Erzähltext → Rätselfrage → Minispiel (optional) → Fakten samt Nutzen fürs Team und Ausblick.
// Warum die Reihenfolge: Wer erst rät, will die Antwort wissen und merkt sie sich besser (docs/PSYCHOLOGIE.md). Das Finale hat einen eigenen Inhalt (finale.js).
import { $, $$, esc, focusLater } from '../core/dom.js';
import { icon } from '../core/icons.js';
import { t } from '../core/i18n.js';
import { reducedMotion } from '../core/env.js';
import { audio } from '../core/audio.js';
import { emit } from '../core/events.js';
import { FINALE } from '../config/layout.js';
import { TIMING } from '../config/timing.js';
import { stationColors, BADGE_ICONS } from '../config/theme.js';
import { World } from '../world/world.js';
import { GAMES, mountGame } from '../games/index.js';
import { progress, MAX_STARS_PER_GAME } from '../app/progress.js';
import { data, derived, station } from '../app/content.js';
import { showOverlay, hideOverlay } from './overlays.js';
import { CONTENT, mountExtras } from './station-content.js';
import { renderFinale } from './finale.js';

const QUIZ_FOCUS_MS = 900;   // erst die Auflösung lesen lassen, dann den Spiel-Knopf anbieten
let cleanupGame = null;
let current = null;
const stopGame = () => { if (cleanupGame) { cleanupGame(); cleanupGame = null; } };
const starRow = (n) => '★'.repeat(n) + '☆'.repeat(MAX_STARS_PER_GAME - n);   // als Text (auch in Titeln nutzbar)

export const currentStation = () => current;
/** Läuft gerade ein Minispiel? (Dann schließt ein Klick neben das Fenster nichts.) */
export const isPlaying = () => $('#station .panel').classList.contains('playing');

export function openStation(id, opts = {}) {
    if (progress.isLocked(id)) { emit('station:locked', id); return; }
    stopGame();
    current = id;
    const def = World.stations.find(s => s.id === id), st = station(id);
    const idx = progress.order.indexOf(id), n = progress.chapters.length;
    const panel = $('#station .panel');
    const [c1, c2] = stationColors(id);
    panel.style.setProperty('--c1', c1); panel.style.setProperty('--c2', c2);
    panel.classList.remove('playing');
    $('#station-emoji').textContent = def.emoji;
    $('#station-era').textContent = st.era || '';
    $('#station-chapter').textContent = id === FINALE ? t('station.finale') : t('station.chapter', { n: idx + 1, total: n });
    $('#station-title').textContent = st.title || def.title;
    $('#station-steps').innerHTML = progress.chapters.map(o => `<i class="${o === id ? 'cur' : progress.visited.has(o) ? 'done' : ''}"></i>`).join('');
    $('#station').dataset.station = id;
    showOverlay('station');
    audio.play('open');
    if (id === FINALE) return renderFinale($('#station-body'));
    if (progress.visited.has(id) || opts.info) renderInfo(id, null);
    else renderStory(id);
}

export function closeStation() {
    stopGame();
    hideOverlay('station');
    $('#station-body').innerHTML = '';
    $('#station .panel').classList.remove('playing');
    const id = current;
    current = null;
    emit('station:closed', id);
}

/** Inhalt neu aufbauen (z. B. nach Sprachwechsel) */
export function rerenderStation() {
    if (!current || isPlaying()) return;
    openStation(current, { info: progress.visited.has(current) });
}

function gameCard(id) {
    const spec = GAMES[id];
    if (!spec) return '';
    const best = progress.best(id);
    return `
        <div class="game-card">
            <div class="gc-icon">${spec.icon}</div>
            <div class="gc-txt">
                <span class="kicker">${esc(t('station.minigame'))} · ${esc(spec.time ? t('station.seconds', { n: spec.time }) : t('games.noLimit'))}</span>
                <strong>${esc(t(`games.${id}.name`))}</strong>
                ${best ? `<span class="gc-best">${esc(t('games.best', { n: best }))} · ${starRow(progress.stars(id))}</span>` : ''}
            </div>
            <button class="btn primary" data-act="play">▶ ${esc(t('games.play'))}</button>
        </div>`;
}

/** {countries} im Text durch die tatsächliche Zahl ersetzen */
const fill = (s) => String(s || '').replace(/\{countries\}/g, derived().countries.length);

/** Rätselfrage über die Person; nach der Antwort steht die Auflösung da */
function quizCard(id) {
    const ask = station(id).ask;
    if (!ask || !(ask.options || []).length) return '';
    return `
        <section class="quiz" aria-labelledby="quiz-q">
            <span class="kicker">${icon('help')} ${esc(t('station.ask'))}</span>
            <h3 id="quiz-q" tabindex="-1">${esc(fill(ask.question))}</h3>
            <div class="quiz-opts" role="group" aria-label="${esc(t('station.askOptions'))}">
                ${ask.options.map((o, i) => `<button type="button" data-opt="${i}"><i aria-hidden="true">${'ABCD'[i]}</i><span>${esc(fill(o))}</span></button>`).join('')}
            </div>
            <p class="quiz-reveal" role="status"></p>
        </section>`;
}
function mountQuiz(box, id) {
    if (!box) return;
    const ask = station(id).ask, right = Number(ask.right), reveal = box.querySelector('.quiz-reveal'), buttons = $$('[data-opt]', box);
    const show = (choice) => {
        const ok = choice === right;
        box.classList.add('answered', ok ? 'ok' : 'no');
        buttons.forEach((b, i) => {
            b.disabled = true;
            b.classList.toggle('right', i === right); b.classList.toggle('wrong', i === choice && !ok);
            if (i === right) b.querySelector('i').innerHTML = icon('check');
        });
        reveal.innerHTML = `<strong>${esc(t(ok ? 'station.askRight' : 'station.askWrong'))}</strong> ${esc(fill(ask.reveal))}`;
    };
    const given = progress.answer(id);
    if (given) return show(given.choice);
    buttons.forEach((b, i) => {
        b.onclick = () => {
            progress.setAnswer(id, i, i === right);
            show(i);
            audio.play(i === right ? 'good' : 'click');
            const play = $('#station-body [data-act="play"]');
            if (!play) return;
            play.classList.add('pulse');
            play.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' });   // auf dem Handy: Auflösung ins Bild holen
            focusLater(play, QUIZ_FOCUS_MS);
        };
    });
}

function renderStory(id) {
    const body = $('#station-body');
    body.innerHTML = `
        <div class="story">
            <img class="story-photo" src="${esc(data().profileImage)}" alt="">
            <div class="story-bubble"><span class="story-name">${esc(t('station.tells', { name: derived().firstName }))}</span><p class="type"></p></div>
        </div>
        ${quizCard(id)}
        ${gameCard(id)}
        <div class="skipline"><button class="linkbtn" data-act="info">${esc(t('station.skipToFacts'))}</button></div>`;
    typeText(body.querySelector('.type'), station(id).story || '');
    body.querySelector('[data-act="info"]').onclick = () => { audio.play('click'); renderInfo(id, null); };
    const play = body.querySelector('[data-act="play"]');
    if (play) play.onclick = () => { audio.play('click'); renderGame(id); };
    const quiz = body.querySelector('.quiz');
    mountQuiz(quiz, id);
    // Fokus auf die Frage, nicht auf Antwort A – sonst wirkt sie wie vorausgewählt
    focusLater((!progress.answer(id) && body.querySelector('#quiz-q')) || play);
}

// Schreibmaschinen-Effekt; ein Klick zeigt sofort den ganzen Text
function typeText(el, text) {
    if (reducedMotion) { el.textContent = text; el.classList.add('doneT'); return; }
    let i = 0;
    el.textContent = '';
    const tick = () => {
        if (!el.isConnected) return;
        i = Math.min(text.length, i + TIMING.TYPE_CHARS_PER_TICK);
        el.textContent = text.slice(0, i);
        if (i < text.length) setTimeout(tick, TIMING.TYPE_TICK_MS); else el.classList.add('doneT');
    };
    el.parentElement.addEventListener('click', () => { i = text.length; el.textContent = text; el.classList.add('doneT'); }, { once: true });
    tick();
}

function renderGame(id) {
    const body = $('#station-body'), panel = $('#station .panel');
    panel.classList.add('playing');
    body.innerHTML = `
        <div class="mg-stage"></div>
        <div class="mg-foot"><button class="linkbtn" data-act="skip">${esc(t('station.skipGame'))}</button></div>`;
    body.querySelector('[data-act="skip"]').onclick = () => { stopGame(); renderInfo(id, null); };
    panel.scrollTop = 0;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    let finished = false;
    cleanupGame = mountGame(GAMES[id], body.querySelector('.mg-stage'), (result) => {
        if (finished) return;
        finished = true;
        stopGame();
        renderInfo(id, result);
    }, (name) => audio.play(name), { data: data(), derived: derived() });
}

function renderInfo(id, result) {
    const st = station(id), firstTime = !progress.visited.has(id);
    progress.markVisited(id);
    const panel = $('#station .panel');
    panel.classList.remove('playing');
    $$('#station-steps i').forEach((el, i) => { if (progress.chapters[i] === id) el.className = 'cur'; });
    const nextId = progress.nextId(), next = nextId && World.stations.find(s => s.id === nextId);
    const nextTitle = next && (station(nextId).title || next.title);
    const stars = result ? result.stars : 0;
    const badge = (firstTime || result) ? `
        <div class="achv ${firstTime ? 'new' : ''}">
            <span class="b-icon">${icon(BADGE_ICONS[id])}</span>
            <div>
                <small>${esc(firstTime ? t('station.unlocked') : t('station.result'))}${result ? `<span class="a-stars">${starRow(stars)}</span>` : ''}</small>
                <strong>${esc(st.badge || '')}</strong>
                ${result ? `<p>${esc(t('station.points', { n: result.score }))}${result.isBest ? ' · ' + esc(t('station.newBest')) : ''}</p>` : ''}
            </div>
        </div>` : '';
    const value = st.value ? `
        <p class="benefit"><small>${esc(progress.firm ? t('station.benefitFirm', { firm: progress.firm }) : t('station.benefit'))}</small>${esc(st.value)}</p>` : '';
    const teaser = nextId && station(nextId).teaser ? `
        <p class="teaser"><span>${esc(t('station.upNext'))}</span> ${esc(station(nextId).teaser)}</p>` : '';
    const body = $('#station-body');
    body.innerHTML = `
        ${badge}
        ${value}
        <div class="info">${(CONTENT[id] || (() => ''))(result)}</div>
        ${teaser}
        <footer class="panel-foot">
            ${GAMES[id] ? `<button class="btn ghost small" data-act="replay">${icon('play')} ${esc(result ? t('station.playAgain') : t('station.playGame'))}</button>` : ''}
            <span class="spacer"></span>
            <button class="btn primary" data-act="next">${esc(next ? t('station.next', { title: nextTitle }) : t('station.backToWorld'))}</button>
        </footer>`;
    if (firstTime) { audio.play('badge'); World.confettiOnPlayer(60); }
    const replay = body.querySelector('[data-act="replay"]');
    if (replay) replay.onclick = () => { audio.play('click'); renderGame(id); };
    const nb = body.querySelector('[data-act="next"]');
    nb.onclick = () => {
        audio.play('click');
        closeStation();
        if (nextId) setTimeout(() => World.walkToStation(nextId), TIMING.WALK_AFTER_CLOSE_MS);
    };
    mountExtras(body, result);
    panel.scrollTop = 0;
    focusLater(nb, 60);
}
