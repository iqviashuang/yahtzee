export const translations = {
  zh: {
    title: '快艇骰子',
    subtitle: '真骰子玩 · 网站算分',
    newGame: '新游戏',
    undo: '撤销',
    confirm: '确认填分',
    playerCount: '玩家人数',
    startGame: '开始游戏',
    playerName: '玩家',
    suggestedTurn: '当前轮到',
    switchPlayer: '玩家',
    enterDice: '点选最终骰面',
    dieRow: '第{n}颗',
    pickCategory: '选择计分类别',
    recommended: '推荐',
    forced: '必须',
    upperSection: '上区',
    lowerSection: '下区',
    upperBonus: '上区奖励 (≥63)',
    yahtzeeBonus: '快艇奖励',
    total: '总分',
    subtotal: '小计',
    gameOver: '游戏结束',
    playAgain: '再来一局',
    winner: '冠军',
    rank: '排名',
    breakdown: '分数明细',
    upperTotal: '上区合计',
    lowerTotal: '下区合计',
    filled: '已填',
    rounds: '轮次',
    mute: '静音',
    unmute: '开启音效',
    lang: 'EN',
    jokerHint: 'Joker：已得快艇，再次五同需按规则填格',
    confirmNewGame: '开始新游戏？当前进度将被清除。',
    yes: '确定',
    no: '取消',
    categories: {
      ones: '一点',
      twos: '二点',
      threes: '三点',
      fours: '四点',
      fives: '五点',
      sixes: '六点',
      threeOfAKind: '三条',
      fourOfAKind: '四条',
      fullHouse: '满堂',
      smallStraight: '小顺',
      largeStraight: '大顺',
      yahtzee: '快艇',
      chance: '机会',
    },
  },
  en: {
    title: 'Yahtzee',
    subtitle: 'Real dice · Digital score',
    newGame: 'New Game',
    undo: 'Undo',
    confirm: 'Confirm Score',
    playerCount: 'Players',
    startGame: 'Start',
    playerName: 'Player',
    suggestedTurn: 'Current turn',
    switchPlayer: 'Players',
    enterDice: 'Tap final dice',
    dieRow: 'Die {n}',
    pickCategory: 'Pick a category',
    recommended: 'Best',
    forced: 'Required',
    upperSection: 'Upper',
    lowerSection: 'Lower',
    upperBonus: 'Upper bonus (≥63)',
    yahtzeeBonus: 'Yahtzee bonus',
    total: 'Total',
    subtotal: 'Subtotal',
    gameOver: 'Game Over',
    playAgain: 'Play Again',
    winner: 'Winner',
    rank: 'Rank',
    breakdown: 'Breakdown',
    upperTotal: 'Upper total',
    lowerTotal: 'Lower total',
    filled: 'Filled',
    rounds: 'Round',
    mute: 'Mute',
    unmute: 'Unmute',
    lang: '中文',
    jokerHint: 'Joker: extra Yahtzee — follow forced category rules',
    confirmNewGame: 'Start a new game? Current progress will be lost.',
    yes: 'Yes',
    no: 'No',
    categories: {
      ones: 'Ones',
      twos: 'Twos',
      threes: 'Threes',
      fours: 'Fours',
      fives: 'Fives',
      sixes: 'Sixes',
      threeOfAKind: 'Three of a Kind',
      fourOfAKind: 'Four of a Kind',
      fullHouse: 'Full House',
      smallStraight: 'Small Straight',
      largeStraight: 'Large Straight',
      yahtzee: 'Yahtzee',
      chance: 'Chance',
    },
  },
};

export function t(lang, key) {
  const parts = key.split('.');
  let val = translations[lang];
  for (const p of parts) {
    val = val?.[p];
  }
  return val ?? key;
}

export function categoryLabel(lang, category) {
  return t(lang, `categories.${category}`);
}

export function bilingualCategoryLabel(category) {
  const zh = translations.zh.categories[category];
  const en = translations.en.categories[category];
  return { zh, en };
}
