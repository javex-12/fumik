export interface GameRuleSpec {
  id: string;
  headline: string;
  bullets: string[];
  controls: string[];
  tip?: string;
}

export const GAME_RULES: Record<string, GameRuleSpec> = {
  chess: {
    id: 'chess',
    headline: 'Outsmart and checkmate the enemy king.',
    bullets: [
      'White moves first. Alternate turns until checkmate, draw, or resignation.',
      'Legal move dots appear when you tap a piece; pawn promotion lets you pick Queen, Rook, Bishop, or Knight.',
      'When using a clock, running out of time loses the match immediately.',
    ],
    controls: ['Tap piece', 'Tap target square', 'Flip board'],
    tip: 'Control the center early and castle to keep your king safe.',
  },
  connect4: {
    id: 'connect4',
    headline: 'Be the first to line up 4 discs in any direction.',
    bullets: [
      'Tap any column to drop your disc to the lowest open slot.',
      'Horizontal, vertical, and diagonal lines of 4 all count as a win.',
      'Dynamic scaling: 2P (6×7), 3P (7×9), 4P (8×10), 5–6P (9×12) — more players, bigger chaos!',
    ],
    controls: ['Tap column', 'Hover preview'],
    tip: 'Watch for double-threats where two different columns win on your next turn.',
  },
  checkers: {
    id: 'checkers',
    headline: 'Capture every opponent piece or block all their moves.',
    bullets: [
      'Move diagonally forward onto dark squares.',
      'If a jump capture is available, you must take it — multi-jumps chain automatically.',
      'Reach the back row to crown a King, which moves and jumps backward too.',
    ],
    controls: ['Tap piece', 'Tap destination'],
    tip: 'Hold your back row as long as possible to stop early opponent Kings.',
  },
  scribble: {
    id: 'scribble',
    headline: 'Draw fast so others guess your secret word.',
    bullets: [
      'One player draws on the shared canvas while everyone else races to type the exact word.',
      'Faster correct guesses earn more points — the drawer also scores for every player who guesses right.',
      'No writing letters or numbers on the canvas — keep it visual!',
    ],
    controls: ['Draw / Touch', 'Color & Brush', 'Undo / Clear', 'Chat Guess'],
  },
  brain: {
    id: 'brain',
    headline: 'Answer AI-generated trivia before the timer hits zero.',
    bullets: [
      'Questions mix every player’s category and difficulty vote.',
      'Correct answers award 100 pts plus a live streak bonus up to +50 pts.',
      'Answers stay hidden until everyone locks in or time runs out.',
    ],
    controls: ['Tap answer'],
  },
  '2048': {
    id: '2048',
    headline: 'Merge matching numbers until you reach 2048.',
    bullets: [
      'Sliding shifts every tile in one direction. Matching tiles merge into double value.',
      'A new 2 or 4 tile spawns after each valid move.',
      'The game ends when the board fills up with no merges left.',
    ],
    controls: ['Arrow Keys', 'WASD', 'Swipe'],
    tip: 'Keep your highest tile pinned inside one corner.',
  },
  snake: {
    id: 'snake',
    headline: 'Eat coral orbs, grow longer, never crash.',
    bullets: [
      'Each orb scores +10 points and extends your tail.',
      'Speed increases smoothly as your score climbs.',
      'Hitting a wall or your own body ends the run.',
    ],
    controls: ['Arrow Keys', 'WASD', 'Mobile D-Pad', 'Space = Pause'],
  },
  skyflap: {
    id: 'skyflap',
    headline: 'Thread every gap with crisp one-tap timing.',
    bullets: [
      'Tap anywhere or press Space to boost upward.',
      'Every pipe gate you pass earns +1 point.',
      'Touching a pipe, ceiling, or floor ends the run immediately.',
    ],
    controls: ['Tap screen', 'Space', 'Up Arrow'],
  },
  minesweeper: {
    id: 'minesweeper',
    headline: 'Reveal every safe tile without hitting a mine.',
    bullets: [
      'Your first tap is always safe and opens a clear zone.',
      'Numbers show how many mines touch that tile (all 8 neighbors).',
      'Flag suspected mines so you don’t tap them by accident.',
    ],
    controls: ['Tap = Reveal', 'Right-Click / Flag Toggle = Flag'],
  },
  wordguess: {
    id: 'wordguess',
    headline: 'Crack the hidden 5-letter word in 6 tries.',
    bullets: [
      'Mint tile = right letter, right spot.',
      'Coral tile = right letter, wrong spot.',
      'Dark tile = letter is not in the word.',
    ],
    controls: ['Keyboard', 'On-screen keys', 'Enter = Submit'],
  },
  memory: {
    id: 'memory',
    headline: 'Flip two tiles at a time and clear every matching pair.',
    bullets: [
      'Match two identical symbols to lock them open.',
      'Consecutive matches build a live combo streak.',
      'Try to clear the full grid in as few moves as possible.',
    ],
    controls: ['Tap card'],
  },
  tetris: {
    id: 'tetris',
    headline: 'Stack falling blocks and clear full horizontal lines.',
    bullets: [
      'Use the ghost outline at the bottom to aim your drops accurately.',
      'Clearing multiple lines at once awards huge bonus points.',
      'Drop speed ramps up every 5 lines cleared.',
    ],
    controls: ['Left / Right', 'Up = Rotate', 'Space = Hard Drop', 'Touch Buttons'],
  },
  hotwire: {
    id: 'hotwire',
    headline: 'Pass the ticking bomb before it blows — sabotage anyone.',
    bullets: [
      'The fuse is hidden! Watch the heat pulse (Warm → Smoking → Critical).',
      'Tap any living player to throw the bomb. Use Mirror to bounce it back, Lock to jam them, or Fake Toss to bait them.',
      'Eliminated players become Ghosts and can cast Chaos Votes to disrupt survivors.',
    ],
    controls: ['Tap player = Throw', 'Sabotage Cards'],
    tip: 'Save your Mirror card until the heat meter turns red!',
  },
  liarsvault: {
    id: 'liarsvault',
    headline: 'Bluff your deposits into the vault — slam BS! to catch liars.',
    bullets: [
      'On your turn, deposit 1–2 secret gems and declare what you claimed to put in.',
      'Any other player can slam BS! immediately. If you lied, you eat the entire vault penalty and lose a life.',
      'Wrongly calling BS on an honest deposit costs the accuser a life instead!',
    ],
    controls: ['Pick gem(s)', 'Claim type', 'Slam BS!'],
  },
  hexcollapse: {
    id: 'hexcollapse',
    headline: 'Every tile cracks and vanishes behind you — last survivor wins.',
    bullets: [
      'Move to any glowing adjacent hex tile before your current tile collapses.',
      'Corner friends to cut off their escape routes and watch them fall.',
      'Collect power-ups: Shockwave blasts neighbors away; Swap trades spots with a random rival.',
    ],
    controls: ['Tap adjacent hex', 'Power-up button'],
  },
  sabotage99: {
    id: 'sabotage99',
    headline: 'Sprint to 100% while ruining whoever is in 1st place.',
    bullets: [
      'Tap BOOST rapidly to sprint ahead and earn sabotage coins.',
      'Spend coins on the leader: Flip Screen, Ink Splat, or Shrink Button.',
      'First player to reach 100% wins — expect total chaos near the finish!',
    ],
    controls: ['Tap Boost', 'Sabotage Shop'],
  },
  suspension: {
    id: 'suspension',
    headline: 'Fix all 6 reactor nodes before meltdown — expose the secret traitor.',
    bullets: [
      'Crew members repair damaged nodes. 1–2 secret Saboteurs look identical and can break them!',
      'Call an Emergency Vote to discuss in live voice chat and eject the suspect.',
      'Crew wins by fixing all 6 nodes or ejecting every Saboteur. Saboteurs win if meltdown hits 0%.',
    ],
    controls: ['Repair / Break Node', 'Emergency Vote'],
  },
};
