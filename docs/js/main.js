import {
  CATEGORIES,
  UPPER_CATEGORIES,
  LOWER_CATEGORIES,
  applyScore,
  filledCount,
  getAvailableCategories,
  getBestCategory,
  grandTotal,
  isGameComplete,
  isJokerSituation,
  isYahtzeeRoll,
  upperBonus,
  upperSubtotal,
  lowerSubtotal,
  yahtzeeBonusPoints,
} from './scoring.js';
import { t, categoryLabel, bilingualCategoryLabel } from './i18n.js';
import { loadGame, saveGame, createInitialState } from './storage.js';
import * as sound from './sound.js';

let state = loadGame() || { phase: 'setup', lang: 'zh', muted: false, setupCount: 2, setupNames: [] };
let activePlayerIndex = 0;
let confirmNewGame = false;

const app = document.getElementById('app');

function persist() {
  saveGame({ ...state, activePlayerIndex });
}

function defaultPlayerName(i, lang) {
  return lang === 'zh' ? `玩家${i + 1}` : `Player ${i + 1}`;
}

function cloneState(s) {
  return structuredClone(s);
}

function pushHistory() {
  state.history = state.history || [];
  state.history.push({
    state: cloneState({ ...state, history: [] }),
    activePlayerIndex,
  });
  if (state.history.length > 30) state.history.shift();
}

function advanceToNextPlayer() {
  const n = state.players.length;
  let idx = activePlayerIndex;
  for (let i = 0; i < n; i++) {
    idx = (idx + 1) % n;
    if (filledCount(state.players[idx]) < CATEGORIES.length) {
      activePlayerIndex = idx;
      state.suggestedPlayerIndex = idx;
      break;
    }
  }
  state.turnNumber = Math.min(...state.players.map(filledCount)) + 1;
}

function renderPips(value) {
  const positions = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8],
  };
  const on = new Set(positions[value] || []);
  let html = '<div class="die-pips">';
  for (let i = 0; i < 9; i++) {
    html += `<span class="pip${on.has(i) ? ' on' : ''}"></span>`;
  }
  html += '</div>';
  return html;
}

function renderDicePicker() {
  if (state.players?.length <= 2) {
    return renderDicePickerColumns();
  }
  return `
    <div class="dice-picker">
      ${state.dice.map((current, rowIdx) => `
        <div class="dice-pick-row">
          <span class="dice-pick-label">${rowIdx + 1}</span>
          <div class="dice-pick-options">
            ${[1, 2, 3, 4, 5, 6].map((val) => renderDieButton(rowIdx, val, current === val)).join('')}
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderDieButton(idx, val, selected) {
  return `
    <button type="button"
      class="die-mini${selected ? ' selected' : ''}"
      data-die-idx="${idx}"
      data-die-val="${val}"
      aria-label="${t(state.lang, 'dieRow').replace('{n}', idx + 1)}: ${val}"
      aria-pressed="${selected}">
      ${renderPips(val)}
    </button>
  `;
}

function renderDicePickerColumns() {
  return `
    <div class="dice-picker-cols">
      ${state.dice.map((current, colIdx) => `
        <div class="dice-col">
          <span class="dice-col-label">${colIdx + 1}</span>
          ${[1, 2, 3, 4, 5, 6].map((val) => renderDieButton(colIdx, val, current === val)).join('')}
        </div>
      `).join('')}
    </div>
  `;
}

function renderHeader(compact = false) {
  const muted = state.muted;
  const turnLine = compact && state.players
    ? `<span class="turn-chip turn-chip-header">${t(state.lang, 'suggestedTurn')}: ${escapeHtml(state.players[activePlayerIndex]?.name || '')} · ${t(state.lang, 'rounds')} ${Math.min(state.turnNumber || 1, 13)}/13</span>`
    : '';
  return `
    <header class="header${compact ? ' header-compact' : ''}">
      <div class="brand">
        <h1>${t(state.lang, 'title')}<span class="brand-en"> / ${state.lang === 'zh' ? 'Yahtzee' : '快艇'}</span></h1>
        ${compact ? turnLine : `<p>${t(state.lang, 'subtitle')}</p>`}
      </div>
      <div class="header-actions">
        ${state.phase === 'playing' ? `<button class="btn btn-sm" id="btn-undo" ${!(state.history?.length) ? 'disabled' : ''}>${t(state.lang, 'undo')}</button>` : ''}
        ${state.phase === 'playing' ? `<button class="btn btn-sm btn-danger" id="btn-new">${t(state.lang, 'newGame')}</button>` : ''}
        <button class="btn btn-icon btn-sm" id="btn-mute" title="${muted ? t(state.lang, 'unmute') : t(state.lang, 'mute')}">${muted ? '🔇' : '🔊'}</button>
        <button class="btn btn-sm" id="btn-lang">${t(state.lang, 'lang')}</button>
      </div>
    </header>
  `;
}

function renderSetup() {
  const count = state.setupCount ?? 2;
  const names = state.setupNames?.length === count
    ? state.setupNames
    : Array.from({ length: count }, (_, i) => defaultPlayerName(i, state.lang));

  return `
    ${renderHeader()}
    <div class="setup panel">
      <h2 class="panel-title">${t(state.lang, 'startGame')}</h2>
      <label>${t(state.lang, 'playerCount')}: 2 – 8</label>
      <div class="player-count-display">${count}</div>
      <input type="range" id="player-range" min="2" max="8" value="${count}" />
      <div class="name-grid">
        ${names.map((name, i) => `
          <input type="text" data-name-idx="${i}" value="${escapeHtml(name)}" placeholder="${defaultPlayerName(i, state.lang)}" />
        `).join('')}
      </div>
      <button class="btn btn-primary" id="btn-start" style="width:100%">${t(state.lang, 'startGame')}</button>
    </div>
  `;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/"/g, '&quot;');
}

function renderScoreCell(player, cat) {
  const val = player.scores[cat];
  if (val === null || val === undefined) return '<td class="empty">—</td>';
  return `<td class="filled">${val}</td>`;
}

function renderScoreboard() {
  const active = activePlayerIndex;
  const head = state.players.map((p, i) => `
    <th class="${i === active ? 'active-col' : ''}">
      <input class="editable-name" data-rename="${i}" value="${escapeHtml(p.name)}" />
    </th>
  `).join('');

  const upperRows = UPPER_CATEGORIES.map((cat) => {
    const b = bilingualCategoryLabel(cat);
    return `
      <tr>
        <td class="cat-label">${state.lang === 'zh' ? b.zh : b.en}<small>${state.lang === 'zh' ? b.en : b.zh}</small></td>
        ${state.players.map((p, i) => {
          const val = p.scores[cat];
          const cls = [i === active ? 'active-col' : '', val !== null && val !== undefined ? 'filled' : 'empty'].filter(Boolean).join(' ');
          return `<td class="${cls}">${val ?? '—'}</td>`;
        }).join('')}
      </tr>
    `;
  }).join('');

  const lowerRows = LOWER_CATEGORIES.map((cat) => {
    const b = bilingualCategoryLabel(cat);
    const extra = cat === 'yahtzee' ? ' / Yahtzee' : '';
    return `
      <tr>
        <td class="cat-label">${state.lang === 'zh' ? b.zh : b.en}${cat === 'yahtzee' ? '' : ''}<small>${state.lang === 'zh' ? b.en : b.zh}${extra}</small></td>
        ${state.players.map((p, i) => {
          const val = p.scores[cat];
          const cls = [i === active ? 'active-col' : '', val !== null && val !== undefined ? 'filled' : 'empty'].filter(Boolean).join(' ');
          return `<td class="${cls}">${val ?? '—'}</td>`;
        }).join('')}
      </tr>
    `;
  }).join('');

  const summaryRows = `
    <tr class="summary-row">
      <td class="cat-label">${t(state.lang, 'upperTotal')}</td>
      ${state.players.map((p, i) => `<td class="${i === active ? 'active-col' : ''}">${upperSubtotal(p)}</td>`).join('')}
    </tr>
    <tr class="summary-row">
      <td class="cat-label">${t(state.lang, 'upperBonus')}</td>
      ${state.players.map((p, i) => `<td class="${i === active ? 'active-col' : ''}">${upperBonus(p) || '—'}</td>`).join('')}
    </tr>
    <tr class="summary-row">
      <td class="cat-label">${t(state.lang, 'lowerTotal')}</td>
      ${state.players.map((p, i) => `<td class="${i === active ? 'active-col' : ''}">${lowerSubtotal(p)}</td>`).join('')}
    </tr>
    <tr class="summary-row">
      <td class="cat-label">${t(state.lang, 'yahtzeeBonus')}</td>
      ${state.players.map((p, i) => `<td class="${i === active ? 'active-col' : ''}">${yahtzeeBonusPoints(p) || '—'}</td>`).join('')}
    </tr>
    <tr class="summary-row">
      <td class="cat-label">${t(state.lang, 'total')}</td>
      ${state.players.map((p, i) => `<td class="${i === active ? 'active-col' : ''}" style="font-size:1.05em">${grandTotal(p)}</td>`).join('')}
    </tr>
  `;

  return `
    <div class="scoreboard-wrap panel">
      <div class="player-tabs player-tabs-readonly player-tabs-scoreboard">
        ${state.players.map((p, i) => `
          <span class="player-tab ${i === activePlayerIndex ? 'active' : ''}">
            ${escapeHtml(p.name)}
            ${state.players.length <= 2 ? `<strong class="player-total">${grandTotal(p)}</strong>` : ''}
            <span class="player-progress">${filledCount(p)}/13</span>
          </span>
        `).join('')}
      </div>
      <table class="scoreboard">
        <thead>
          <tr>
            <th></th>
            ${head}
          </tr>
        </thead>
        <tbody>
          <tr class="section-row"><td colspan="${state.players.length + 1}">${t(state.lang, 'upperSection')}</td></tr>
          ${upperRows}
          <tr class="section-row"><td colspan="${state.players.length + 1}">${t(state.lang, 'lowerSection')}</td></tr>
          ${lowerRows}
          ${summaryRows}
        </tbody>
      </table>
    </div>
  `;
}

function buildCategoryButtons(player) {
  const categories = getAvailableCategories(player, state.dice);
  const best = getBestCategory(categories);
  const joker = isJokerSituation(player, state.dice);

  const html = categories.map((item) => {
    const selected = state.selectedCategory === item.category;
    const classes = [
      'category-btn',
      selected ? 'selected' : '',
      best && best.category === item.category ? 'recommended' : '',
      item.forced ? 'forced' : '',
    ].filter(Boolean).join(' ');

    let badges = '';
    if (item.forced) badges += `<span class="badge badge-forced">${t(state.lang, 'forced')}</span> `;
    else if (best && best.category === item.category) badges += `<span class="badge badge-rec">${t(state.lang, 'recommended')}</span> `;

    const b = bilingualCategoryLabel(item.category);
    const label = state.lang === 'zh' ? b.zh : b.en;
    const sub = state.lang === 'zh' ? b.en : b.zh;

    return `
      <button type="button" class="${classes}" data-category="${item.category}">
        <span class="cat-btn-label">${badges}${label}<small class="cat-btn-sub">${sub}</small></span>
        <span class="score-val">${item.score}</span>
      </button>
    `;
  }).join('');

  return { html, joker };
}

function renderDicePanel() {
  return `
    <div class="panel dice-panel">
      <p class="panel-title panel-title-tight">${t(state.lang, 'enterDice')}</p>
      ${renderDicePickerColumns()}
    </div>
  `;
}

function renderCategoryPanel(categoryButtons, joker) {
  return `
    <div class="panel cat-panel">
      <p class="panel-title panel-title-tight">${t(state.lang, 'pickCategory')}</p>
      <div class="category-list">${categoryButtons || `<p class="empty-hint">—</p>`}</div>
      ${joker ? `<p class="joker-hint">${t(state.lang, 'jokerHint')}</p>` : ''}
      <div class="confirm-row">
        <button type="button" class="btn btn-primary" id="btn-confirm" ${!state.selectedCategory ? 'disabled' : ''}>
          ${t(state.lang, 'confirm')}
        </button>
      </div>
    </div>
  `;
}

function renderPlayPanel() {
  const player = state.players[activePlayerIndex];
  const { html: categoryButtons, joker } = buildCategoryButtons(player);

  return `
    <div class="panel play-panel">
      <div class="play-main">
        <div class="play-dice-section">
          <p class="panel-title panel-title-tight">${t(state.lang, 'enterDice')}</p>
          ${renderDicePicker()}
        </div>
        <div class="play-cat-section">
          <p class="panel-title panel-title-tight">${t(state.lang, 'pickCategory')}</p>
          <div class="category-list">${categoryButtons || `<p class="empty-hint">—</p>`}</div>
          ${joker ? `<p class="joker-hint">${t(state.lang, 'jokerHint')}</p>` : ''}
          <div class="confirm-row">
            <button type="button" class="btn btn-primary" id="btn-confirm" ${!state.selectedCategory ? 'disabled' : ''}>
              ${t(state.lang, 'confirm')}
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function renderEndGame() {
  const ranked = [...state.players]
    .map((p, i) => ({ ...p, index: i, total: grandTotal(p) }))
    .sort((a, b) => b.total - a.total);

  const medals = ['🥇', '🥈', '🥉'];

  return `
    <div class="overlay" id="end-overlay">
      <div class="confetti" id="confetti"></div>
      <div class="end-card">
        <div class="trophy">🏆</div>
        <h2>${t(state.lang, 'gameOver')}</h2>
        <p class="winner-name">${t(state.lang, 'winner')}: ${escapeHtml(ranked[0].name)} — ${ranked[0].total}</p>
        <p class="panel-title">${t(state.lang, 'rank')}</p>
        <div class="rank-list">
          ${ranked.map((p, i) => `
            <div class="rank-item ${i === 0 ? 'first' : ''}">
              <span class="rank-num">${medals[i] || i + 1}</span>
              <div>
                <strong>${escapeHtml(p.name)}</strong>
                <div class="rank-details">
                  ${t(state.lang, 'upperTotal')}: ${upperSubtotal(p)} + ${t(state.lang, 'upperBonus')}: ${upperBonus(p)} ·
                  ${t(state.lang, 'lowerTotal')}: ${lowerSubtotal(p)} ·
                  ${t(state.lang, 'yahtzeeBonus')}: ${yahtzeeBonusPoints(p)}
                </div>
              </div>
              <span class="rank-total">${p.total}</span>
            </div>
          `).join('')}
        </div>
        <div class="confirm-row" style="margin-top:20px">
          <button class="btn btn-primary" id="btn-play-again" style="flex:1">${t(state.lang, 'playAgain')}</button>
        </div>
      </div>
    </div>
  `;
}

function renderConfirmModal() {
  if (!confirmNewGame) return '';
  return `
    <div class="modal-backdrop" id="modal-backdrop">
      <div class="modal">
        <p>${t(state.lang, 'confirmNewGame')}</p>
        <div class="modal-actions">
          <button class="btn" id="modal-no">${t(state.lang, 'no')}</button>
          <button class="btn btn-primary" id="modal-yes">${t(state.lang, 'yes')}</button>
        </div>
      </div>
    </div>
  `;
}

function render() {
  if (state.phase === 'setup') {
    app.className = 'app app-setup';
    delete app.dataset.players;
    app.innerHTML = renderSetup() + renderConfirmModal();
  } else {
    app.className = 'app app-game';
    app.dataset.players = String(state.players.length);
    const endOverlay = isGameComplete(state.players) ? renderEndGame() : '';
    const player = state.players[activePlayerIndex];
    const { html: categoryButtons, joker } = buildCategoryButtons(player);
    const duo = state.players.length <= 2;
    const layout = duo
      ? `<div class="game-layout game-layout-duo">
          ${renderScoreboard()}
          ${renderDicePanel()}
          ${renderCategoryPanel(categoryButtons, joker)}
        </div>`
      : `<div class="game-layout">
          ${renderScoreboard()}
          ${renderPlayPanel()}
        </div>`;
    app.innerHTML = renderHeader(true) + layout + endOverlay + renderConfirmModal();

    if (isGameComplete(state.players) && state.showEndCelebration !== false) {
      spawnConfetti();
      if (!state.muted && !state._celebrationPlayed) {
        sound.playWin();
        state._celebrationPlayed = true;
        persist();
      }
    }
  }
  bindEvents();
}

function spawnConfetti() {
  const container = document.getElementById('confetti');
  if (!container || container.childElementCount > 0) return;
  const colors = ['#d4a853', '#5cb87a', '#f5eeda', '#c45c4a', '#6aaed6'];
  for (let i = 0; i < 60; i++) {
    const el = document.createElement('div');
    el.className = 'confetti-piece';
    el.style.left = `${Math.random() * 100}%`;
    el.style.background = colors[i % colors.length];
    el.style.animationDuration = `${2 + Math.random() * 2}s`;
    el.style.animationDelay = `${Math.random() * 0.8}s`;
    el.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    container.appendChild(el);
  }
}

function bindEvents() {
  document.getElementById('btn-lang')?.addEventListener('click', () => {
    state.lang = state.lang === 'zh' ? 'en' : 'zh';
    persist();
    render();
  });

  document.getElementById('btn-mute')?.addEventListener('click', () => {
    state.muted = !state.muted;
    persist();
    render();
  });

  document.getElementById('player-range')?.addEventListener('input', (e) => {
    const count = Number(e.target.value);
    state.setupCount = count;
    state.setupNames = Array.from({ length: count }, (_, i) =>
      state.setupNames?.[i] ?? defaultPlayerName(i, state.lang),
    );
    persist();
    render();
  });

  document.querySelectorAll('[data-name-idx]').forEach((input) => {
    input.addEventListener('input', (e) => {
      const idx = Number(e.target.dataset.nameIdx);
      state.setupNames = state.setupNames || [];
      state.setupNames[idx] = e.target.value;
    });
  });

  document.getElementById('btn-start')?.addEventListener('click', () => {
    const count = state.setupCount ?? 2;
    const names = Array.from({ length: count }, (_, i) => {
      const val = document.querySelector(`[data-name-idx="${i}"]`)?.value?.trim();
      return val || defaultPlayerName(i, state.lang);
    });
    const lang = state.lang;
    const muted = state.muted;
    state = createInitialState(count);
    state.lang = lang;
    state.muted = muted;
    state.players.forEach((p, i) => { p.name = names[i]; });
    activePlayerIndex = 0;
    state.suggestedPlayerIndex = 0;
    state.selectedCategory = null;
    persist();
    render();
  });

  document.getElementById('btn-new')?.addEventListener('click', () => {
    confirmNewGame = true;
    render();
  });

  document.getElementById('modal-yes')?.addEventListener('click', () => {
    confirmNewGame = false;
    const lang = state.lang;
    const muted = state.muted;
    state = { phase: 'setup', lang, muted, setupCount: 2, setupNames: [] };
    activePlayerIndex = 0;
    persist();
    render();
  });

  document.getElementById('modal-no')?.addEventListener('click', () => {
    confirmNewGame = false;
    render();
  });

  document.getElementById('btn-undo')?.addEventListener('click', () => {
    if (!state.history?.length) return;
    const prev = state.history.pop();
    state = prev.state;
    activePlayerIndex = prev.activePlayerIndex;
    if (!state.muted) sound.playUndo();
    persist();
    render();
  });

  document.querySelectorAll('[data-die-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.dieIdx);
      const val = Number(btn.dataset.dieVal);
      state.dice[idx] = val;
      state.selectedCategory = null;
      if (!state.muted) sound.playDiceClick();
      persist();
      render();
    });
  });

  document.querySelectorAll('[data-category]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedCategory = btn.dataset.category;
      persist();
      render();
    });
  });

  document.getElementById('btn-confirm')?.addEventListener('click', () => {
    if (!state.selectedCategory) return;
    const player = state.players[activePlayerIndex];
    try {
      pushHistory();
      const updated = applyScore(player, state.dice, state.selectedCategory);
      state.players[activePlayerIndex] = updated;

      const scoredYahtzee = state.selectedCategory === 'yahtzee' && updated.scores.yahtzee === 50;
      const jokerBonus = isJokerSituation(player, state.dice);

      if (!state.muted) {
        if (scoredYahtzee || (jokerBonus && isYahtzeeRoll(state.dice))) sound.playYahtzee();
        else sound.playScore();
      }

      state.selectedCategory = null;
      state.dice = [1, 2, 3, 4, 5];
      advanceToNextPlayer();

      if (isGameComplete(state.players)) {
        state.showEndCelebration = true;
        state._celebrationPlayed = false;
      }

      persist();
      render();
    } catch (err) {
      console.error(err);
    }
  });

  document.querySelectorAll('[data-rename]').forEach((input) => {
    input.addEventListener('change', (e) => {
      const idx = Number(e.target.dataset.rename);
      const val = e.target.value.trim();
      if (val) state.players[idx].name = val;
      persist();
    });
  });

  document.getElementById('btn-play-again')?.addEventListener('click', () => {
    const lang = state.lang;
    const muted = state.muted;
    const count = state.players.length;
    const names = state.players.map((p) => p.name);
    state = createInitialState(count);
    state.lang = lang;
    state.muted = muted;
    state.players.forEach((p, i) => { p.name = names[i]; });
    activePlayerIndex = 0;
    state.suggestedPlayerIndex = 0;
    persist();
    render();
  });
}

// Restore active player index from saved state
if (state.activePlayerIndex !== undefined) {
  activePlayerIndex = state.activePlayerIndex;
  state.suggestedPlayerIndex = activePlayerIndex;
}
if (state.phase === 'playing' && !state.players) {
  state.phase = 'setup';
}

document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });
document.addEventListener('gestureend', (e) => e.preventDefault(), { passive: false });

render();
