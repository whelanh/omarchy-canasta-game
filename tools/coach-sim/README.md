# Coach strategy simulator

Head-to-head testing of the Canasta Coach's strategies.

It builds a throwaway, instrumented copy of the game (with strategy knobs and a
simulation API), then plays many hands with the human seat following the
Coach's own plan — drawing or taking the discard pile, then melding, laying off
and discarding — against the three built-in bots. Two or more Coach policies
run on the **same deals** so they can be compared pair-wise.

## Run it

```bash
cd <repo>
N=2000 \
POLICIES='[{"name":"current","ps":1,"wp":0},{"name":"conservative","ps":0.15,"wp":60}]' \
node tools/coach-sim/sim.mjs
```

Requires Node, `playwright-core` (installed automatically if missing), and a
Chromium binary (default `/usr/bin/chromium`, override with `CHROME`).

To compare two versions of the game itself (for example `HEAD` against your
working copy), give a policy a `game` path; each is instrumented into its own
copy and played on the same deals:

```bash
git show HEAD:index.html > /tmp/base.html
N=2000 POLICIES='[{"name":"base","game":"/tmp/base.html"},{"name":"new","game":"index.html"}]' \
node tools/coach-sim/sim.mjs
```

## Knobs

`build-harness.mjs` patches the game to read these from the URL fragment:

- `wildpenalty` — penalty per wild card sitting in an unfinished (non-canasta) meld.
- `progressscale` — multiplier on the Coach's canasta-progress heuristic.
- `goout` — the going-out bonus the Coach optimises for (default 100).
- `wildkeep` — flat bonus per wild card held in hand (tests wild valuation).
- `freeze` — when 1, price the benefit of discarding a wild to freeze the pile
  and deny an opponent a near-complete Canasta.
- `pairhold` — value per natural pair (or more) kept in hand, scaled by
  `1 + pile size / 5`: the chance to take the pile when an opponent discards
  that rank. Applies after the team's first meld; `pairpremeld=1` applies it
  from the start of the hand.
- `seed` — RNG seed; `sim.mjs` sets it per hand so runs are reproducible.

To add a knob for a new experiment, add its `launchParam(...)` read in
`build-harness.mjs`, use it somewhere in the Coach, and pass it through the
`POLICIES` JSON in `sim.mjs`.

## Output

Per policy: mean team-0 and team-1 round score, mean wilds melded, mean
canastas, go-out rate, take-pile rate. Each non-baseline policy is also
compared to the baseline on the same seeds (mean difference, standard error,
net difference — our round score minus theirs, which is what wins matches —
with its standard error, win/loss/tie counts, wild-count difference). Judge a
change by the net difference: a Coach that raises both teams' scores is not
better.

## Notes

- The instrumented copy is written to `os.tmpdir()` and rebuilt every run; the
  shipped `index.html` is never modified.
- The baseline is the first entry in `POLICIES`.
- Round scores are heavy-tailed; use a few thousand hands before trusting a
  mean difference.
- The bots are the shipped simple bots. Stronger opponents could reward or
  punish a given strategy differently.
