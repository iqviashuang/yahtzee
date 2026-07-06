const STORAGE_KEY = 'yahtzee-game-v1';

export function loadGame() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveGame(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function clearGame() {
  localStorage.removeItem(STORAGE_KEY);
}

export function createInitialState(playerCount = 2) {
  const players = Array.from({ length: playerCount }, (_, i) => ({
    name: `玩家${i + 1}`,
    scores: Object.fromEntries(
      [
        'ones', 'twos', 'threes', 'fours', 'fives', 'sixes',
        'threeOfAKind', 'fourOfAKind', 'fullHouse',
        'smallStraight', 'largeStraight', 'yahtzee', 'chance',
      ].map((c) => [c, null]),
    ),
    yahtzeeBonuses: 0,
  }));

  return {
    phase: 'playing',
    players,
    suggestedPlayerIndex: 0,
    turnNumber: 1,
    dice: [1, 2, 3, 4, 5],
    selectedCategory: null,
    lang: 'zh',
    muted: false,
    history: [],
    showEndCelebration: false,
  };
}
