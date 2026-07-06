export const CATEGORIES = [
  'ones', 'twos', 'threes', 'fours', 'fives', 'sixes',
  'threeOfAKind', 'fourOfAKind', 'fullHouse',
  'smallStraight', 'largeStraight', 'yahtzee', 'chance',
];

export const UPPER_CATEGORIES = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'];
export const LOWER_CATEGORIES = [
  'threeOfAKind', 'fourOfAKind', 'fullHouse',
  'smallStraight', 'largeStraight', 'yahtzee', 'chance',
];

export const FACE_BY_CATEGORY = {
  ones: 1, twos: 2, threes: 3, fours: 4, fives: 5, sixes: 6,
};

export function countDice(dice) {
  const counts = [0, 0, 0, 0, 0, 0, 0];
  for (const d of dice) counts[d]++;
  return counts;
}

export function diceSum(dice) {
  return dice.reduce((a, b) => a + b, 0);
}

export function isYahtzeeRoll(dice) {
  return dice.length === 5 && countDice(dice)[dice[0]] === 5;
}

export function isFullHouse(dice) {
  const vals = Object.values(countDice(dice)).filter((c) => c > 0);
  return vals.includes(3) && vals.includes(2);
}

export function isSmallStraight(dice) {
  const unique = new Set(dice);
  const straights = [
    [1, 2, 3, 4],
    [2, 3, 4, 5],
    [3, 4, 5, 6],
  ];
  return straights.some((s) => s.every((n) => unique.has(n)));
}

export function isLargeStraight(dice) {
  const key = [...new Set(dice)].sort((a, b) => a - b).join(',');
  return key === '1,2,3,4,5' || key === '2,3,4,5,6';
}

export function scoreUpper(dice, face) {
  return dice.filter((d) => d === face).reduce((a, b) => a + b, 0);
}

export function scoreCategory(dice, category) {
  switch (category) {
    case 'ones': return scoreUpper(dice, 1);
    case 'twos': return scoreUpper(dice, 2);
    case 'threes': return scoreUpper(dice, 3);
    case 'fours': return scoreUpper(dice, 4);
    case 'fives': return scoreUpper(dice, 5);
    case 'sixes': return scoreUpper(dice, 6);
    case 'threeOfAKind':
      return countDice(dice).some((c) => c >= 3) ? diceSum(dice) : 0;
    case 'fourOfAKind':
      return countDice(dice).some((c) => c >= 4) ? diceSum(dice) : 0;
    case 'fullHouse':
      return isFullHouse(dice) ? 25 : 0;
    case 'smallStraight':
      return isSmallStraight(dice) ? 30 : 0;
    case 'largeStraight':
      return isLargeStraight(dice) ? 40 : 0;
    case 'yahtzee':
      return isYahtzeeRoll(dice) ? 50 : 0;
    case 'chance':
      return diceSum(dice);
    default:
      return 0;
  }
}

export function scoreJokerLower(category) {
  switch (category) {
    case 'threeOfAKind':
    case 'fourOfAKind':
      return 0; // joker in these uses full dice sum - handled separately
    case 'fullHouse': return 25;
    case 'smallStraight': return 30;
    case 'largeStraight': return 40;
    case 'chance': return 0; // uses dice sum
    default: return 0;
  }
}

export function hasScoredYahtzee(player) {
  return player.scores.yahtzee === 50;
}

export function upperSubtotal(player) {
  return UPPER_CATEGORIES.reduce((sum, cat) => sum + (player.scores[cat] ?? 0), 0);
}

export function upperBonus(player) {
  return upperSubtotal(player) >= 63 ? 35 : 0;
}

export function lowerSubtotal(player) {
  return LOWER_CATEGORIES.reduce((sum, cat) => sum + (player.scores[cat] ?? 0), 0);
}

export function yahtzeeBonusPoints(player) {
  return (player.yahtzeeBonuses ?? 0) * 100;
}

export function grandTotal(player) {
  return upperSubtotal(player) + upperBonus(player) + lowerSubtotal(player) + yahtzeeBonusPoints(player);
}

export function filledCount(player) {
  return CATEGORIES.filter((c) => player.scores[c] !== null && player.scores[c] !== undefined).length;
}

export function isGameComplete(players) {
  return players.every((p) => filledCount(p) === CATEGORIES.length);
}

function upperCategoryForFace(face) {
  return ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes'][face - 1];
}

function isCategoryOpen(player, category) {
  return player.scores[category] === null || player.scores[category] === undefined;
}

export function isJokerSituation(player, dice) {
  return hasScoredYahtzee(player) && isYahtzeeRoll(dice);
}

export function getJokerForcedCategory(player, dice) {
  if (!isJokerSituation(player, dice)) return null;
  const face = dice[0];
  const upperCat = upperCategoryForFace(face);
  if (isCategoryOpen(player, upperCat)) return upperCat;
  return null;
}

export function getCategoryScore(player, dice, category) {
  if (isJokerSituation(player, dice)) {
    const forcedUpper = getJokerForcedCategory(player, dice);
    if (forcedUpper) {
      return category === forcedUpper ? scoreUpper(dice, dice[0]) : null;
    }
    if (UPPER_CATEGORIES.includes(category)) {
      return isCategoryOpen(player, category) ? scoreUpper(dice, FACE_BY_CATEGORY[category]) : null;
    }
    if (category === 'yahtzee') return null;
    if (!isCategoryOpen(player, category)) return null;
    if (category === 'threeOfAKind' || category === 'fourOfAKind' || category === 'chance') {
      return diceSum(dice);
    }
    return scoreJokerLower(category);
  }
  if (!isCategoryOpen(player, category)) return null;
  return scoreCategory(dice, category);
}

export function getAvailableCategories(player, dice) {
  const joker = isJokerSituation(player, dice);
  const forcedUpper = joker ? getJokerForcedCategory(player, dice) : null;

  if (joker && forcedUpper) {
    return [{
      category: forcedUpper,
      score: scoreUpper(dice, dice[0]),
      forced: true,
      disabled: false,
      hidden: false,
    }];
  }

  if (joker) {
    const items = [];
    for (const cat of LOWER_CATEGORIES) {
      if (cat === 'yahtzee' || !isCategoryOpen(player, cat)) continue;
      let score;
      if (cat === 'threeOfAKind' || cat === 'fourOfAKind' || cat === 'chance') {
        score = diceSum(dice);
      } else {
        score = scoreJokerLower(cat);
      }
      items.push({ category: cat, score, forced: false, disabled: false, hidden: false });
    }
    for (const cat of UPPER_CATEGORIES) {
      if (!isCategoryOpen(player, cat)) continue;
      items.push({ category: cat, score: 0, forced: false, disabled: false, hidden: false });
    }
    return items;
  }

  return CATEGORIES.filter((cat) => isCategoryOpen(player, cat)).map((category) => ({
    category,
    score: scoreCategory(dice, category),
    forced: false,
    disabled: false,
    hidden: false,
  }));
}

export function getBestCategory(categories) {
  const valid = categories.filter((c) => !c.disabled);
  if (!valid.length) return null;
  return valid.reduce((best, cur) => (cur.score > best.score ? cur : best), valid[0]);
}

export function createPlayer(name) {
  const scores = {};
  for (const cat of CATEGORIES) scores[cat] = null;
  return { name, scores, yahtzeeBonuses: 0 };
}

export function applyScore(player, dice, category) {
  const available = getAvailableCategories(player, dice);
  const match = available.find((c) => c.category === category);
  if (!match) throw new Error('Invalid category');

  const next = structuredClone(player);
  next.scores[category] = match.score;

  if (isJokerSituation(player, dice)) {
    next.yahtzeeBonuses = (next.yahtzeeBonuses ?? 0) + 1;
  }

  return next;
}
