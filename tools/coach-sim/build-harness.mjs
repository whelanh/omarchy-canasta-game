// Build a self-contained, instrumented copy of the Canasta game that the
// Coach strategy simulator drives. The copy is a throwaway file in os.tmpdir();
// every run rebuilds it, so it never goes stale and nothing in the shipped
// game is touched.
//
// The instrumented copy reads strategy knobs from the URL hash:
//   wildpenalty   penalty per wild card sitting in an unfinished (non-canasta) meld
//   progressscale multiplier on the Coach's canasta-progress heuristic
//   seed          RNG seed (see sim.mjs)
//
// To add a new knob for a future experiment, patch the matching line here and
// read it in sim.mjs via launchParam().
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const gameHtml = path.resolve(here, '..', '..', 'index.html');
const out = path.join(os.tmpdir(), 'canasta-coach-sim.html');

export function buildHarness(outPath = out, inPath = gameHtml) {
  let html = fs.readFileSync(inPath, 'utf8');
  // Warn when a knob patch no longer matches the game, so a renamed line does
  // not silently turn an experiment into a copy of the baseline.
  const patch = (from, to) => {
    if (!html.includes(from)) console.warn(`build-harness: patch not applied (${inPath}): ${from.split('\n')[0].trim()}`);
    html = html.replace(from, to);
  };

  // Strategy knobs, right after COACH_MARGIN.
  patch(
    'const COACH_MARGIN = 14;',
    'const COACH_MARGIN = 14;\n'
    + 'const COACH_WILD_PENALTY = Number(launchParam(\'wildpenalty\') ?? 0);\n'
    + 'const COACH_PROGRESS_SCALE = Number(launchParam(\'progressscale\') ?? 1);\n'
    + 'const COACH_GOOUT_BONUS = Number(launchParam(\'goout\') ?? 100);\n'
    + 'const COACH_WILD_KEEP = Number(launchParam(\'wildkeep\') ?? 0);\n'
    + 'const COACH_FREEZE = Number(launchParam(\'freeze\') ?? 0);\n'
    + 'const COACH_PAIR_HOLD = Number(launchParam(\'pairhold\') ?? 0);\n'
    + 'const COACH_PAIR_PREMELD = Number(launchParam(\'pairpremeld\') ?? 0);'
  );

  // Wild keep bonus (testing whether held wilds are under-valued).
  patch(
    '  for (const card of wilds) value += card.meldValue * 0.9 + 10;',
    '  for (const card of wilds) value += card.meldValue * 0.9 + 10 + COACH_WILD_KEEP;'
  );

  // Narrow freeze: discarding a wild to deny an opponent a near-complete canasta.
  // A discarded wild blocks the pile, so there is no layoff giveaway; skip the
  // opponent-layoff risk for wilds when freeze is on.
  patch(
    '  const oppLayoff = opponentMelds.find(meld => validateLayoff(meld, [card]).ok);',
    '  const oppLayoff = (COACH_FREEZE && card.wild) ? null : opponentMelds.find(meld => validateLayoff(meld, [card]).ok);'
  );
  patch(
    'function coachTerminal(state, discard) {\n'
    + '  const hand = state.hand.filter(card => card.id !== discard.id);\n'
    + '  const canasta = coachHasCanasta(state.melds, 0);\n'
    + '  const goingOut = hand.length === 0 && canasta;\n'
    + '  const value = coachEvaluate({ ...state, hand }, { goingOut }) - coachDiscardRisk(state, discard);\n'
    + '  return { value, discard, goingOut };\n'
    + '}',
    'function coachFreezeBenefit(state, card) {\n'
    + '  if (!COACH_FREEZE || !card.wild) return 0;\n'
    + '  const top = topCard();\n'
    + '  if (!top || top.wild || top.blackThree || top.redThree) return 0;\n'
    + '  if (discard.some(c => c.wild || c.redThree)) return 0;\n'
    + '  const oppMeld = state.melds.find(m => m.team === 1 && m.cards.some(c => !c.wild && c.rank === top.rank));\n'
    + '  if (!oppMeld || oppMeld.cards.length < 5) return 0;\n'
    + '  const canastaBonus = oppMeld.cards.some(c => c.wild) ? 300 : 500;\n'
    + '  const pilePoints = discard.reduce((s, c) => s + c.meldValue, 0);\n'
    + '  let benefit = pilePoints * 0.6;\n'
    + '  if (oppMeld.cards.length === 6) benefit += canastaBonus;\n'
    + '  else if (oppMeld.cards.length === 5) benefit += canastaBonus * 0.3;\n'
    + '  return benefit;\n'
    + '}\n'
    + '\n'
    + 'function coachTerminal(state, discard) {\n'
    + '  const hand = state.hand.filter(card => card.id !== discard.id);\n'
    + '  const canasta = coachHasCanasta(state.melds, 0);\n'
    + '  const goingOut = hand.length === 0 && canasta;\n'
    + '  const value = coachEvaluate({ ...state, hand }, { goingOut })\n'
    + '    - coachDiscardRisk(state, discard)\n'
    + '    + coachFreezeBenefit(state, discard);\n'
    + '  return { value, discard, goingOut };\n'
    + '}'
  );

  // Pair hold: value each natural pair (or more) kept in hand as a way to take
  // the pile when an opponent discards that rank, growing with the pile's size.
  // Off before the team's first meld unless pairpremeld is set.
  patch(
    '  for (const card of state.hand) {\n    if (card.blackThree) value += card.meldValue * 0.4;',
    '  if (COACH_PAIR_HOLD && (COACH_PAIR_PREMELD || !firstMeldPending)) {\n'
    + '    const pileSize = (state.pile ?? []).length;\n'
    + '    for (const [, cards] of byRank) {\n'
    + '      if (cards.length >= 2) value += COACH_PAIR_HOLD * (1 + pileSize / 5);\n'
    + '    }\n'
    + '  }\n'
    + '  for (const card of state.hand) {\n    if (card.blackThree) value += card.meldValue * 0.4;'
  );

  // Scale the canasta-progress heuristic.
  patch(
    '    value += bonus * confidence * (count / 7);\n    if (count === 6) value += 40;',
    '    value += bonus * confidence * (count / 7) * COACH_PROGRESS_SCALE;\n    if (count === 6) value += 40 * COACH_PROGRESS_SCALE;'
  );

  // Wild penalty, applied to wilds in unfinished melds.
  patch(
    '  if (goingOut) value += 100;\n  return value;',
    '  if (COACH_WILD_PENALTY) {\n'
    + '    for (const meld of ours) {\n'
    + '      if (meld.cards.length >= 7) continue;\n'
    + '      const wilds = meld.cards.filter(card => card.wild).length;\n'
    + '      if (wilds) value -= wilds * COACH_WILD_PENALTY;\n'
    + '    }\n'
    + '  }\n'
    + '  if (goingOut) value += COACH_GOOUT_BONUS;\n'
    + '  return value;'
  );

  // The simulation API.
  const hook = `
window.__canasta = {
  globals: () => ({ state, phase, turn, hands, melds, staged, discard, stock, totals, roundNo, turnMeldValue, firstMeldTurn, meldedThisRound, meldedBy, turnLayoff, redThrees, scorecardData, pendingPrompt, needsDeal, pendingMeld }),
  state: coachCloneState,
  search: coachSearch,
  compute: coachCompute,
  advice: () => coachAdvice,
  potential: coachHandPotential,
  risk: coachDiscardRisk,
  terminal: coachTerminal,
  evaluate: coachEvaluate,
  drawAdvice: coachDrawAdvice,
  takeState: coachTakeState,
  drawEstimate: coachDrawEstimate,
  makeCard,
  stage: ids => { staged.clear(); for (const id of ids) staged.add(id); render(); },
  set: props => {
    if ('state' in props) state = props.state;
    if ('phase' in props) phase = props.phase;
    if ('turn' in props) turn = props.turn;
    if ('turnMeldValue' in props) turnMeldValue = props.turnMeldValue;
    if ('firstMeldTurn' in props) firstMeldTurn = props.firstMeldTurn;
    if ('meldedThisRound' in props) meldedThisRound = props.meldedThisRound;
    render();
  },
  setSeed: v => { _seed = v >>> 0; },
  humanDraw, humanTake, humanMeld, humanDiscard, humanGoOut, discardCard, resolvePrompt, closeScorecard, startRound,
  update, STEP,
  clearKeys: () => { _pressed.clear(); _stepPressed.clear(); },
};
`;
  patch('renderer.setAnimationLoop(frame);', hook + '\nrenderer.setAnimationLoop(frame);');
  fs.writeFileSync(outPath, html);
  // The game loads three.js from a three.min.js beside it when there is none
  // in the folder above, so put the repository's copy next to the harness.
  const three = path.resolve(here, '..', '..', 'three.min.js');
  if (fs.existsSync(three)) fs.copyFileSync(three, path.join(path.dirname(outPath), 'three.min.js'));
  return outPath;
}

export { gameHtml, out };

// Self-execute when run directly, so `node build-harness.mjs` regenerates the
// throwaway copy by hand.
import { pathToFileURL } from 'node:url';
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  buildHarness();
  console.log('built', out);
}
