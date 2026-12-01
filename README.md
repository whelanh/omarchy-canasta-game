# Canasta for Omarchy Game Vibes

An original, single-file Classic Canasta game for Omarchy Game Vibes, which also runs in any modern browser. Play four-handed partnership Canasta against three bots, with rule explanations when a move is not allowed.

![The Canasta table](screenshot-light.png)

## Play in your browser

No Omarchy install needed. Play the hosted version at:

**https://whelanh.github.io/omarchy-canasta-game/**

The browser version follows your OS or browser light/dark preference. It needs WebGL and a physical keyboard.

## Install for Omarchy

```bash
omarchy games vibes install https://github.com/whelanh/omarchy-canasta-game.git
```

Or open the Game Vibes menu, choose **Install > Gaming > Game Vibes**, and paste the URL. The repo name normalizes to the installed game name `canasta`.

## Controls

- `←` / `→`: move through your hand
- `Space` / `Enter`: stage or unstage a card
- `D`: draw from the stock
- `T`: take the discard pile
- `F`: meld staged cards, or add them to your team's matching meld
- `X`: discard the selected card (the button names it)
- `O`: go out (meld the rest, or all but one and discard)
- `V`: sort your hand · `C`: clear staged cards
- `H`: Coach on or off
- `Esc` / `P`: pause · `Q`: back to Game Vibes (or the previous page in a browser)
- `?`: help

Click any of your team's melds to add the staged cards to it.

## Coach

The Coach watches the move you are staging and compares it with the best scoring line it can find. A dim COACH light bulb sits at the bottom right while the Coach is on; it lights up when it has a suggestion — a meld you have not made, a safer discard, a layoff you are about to throw away, a pile worth taking, or a chance to go out. Hover over it, or click it, to read the suggested sequence. When it is dim, clicking it explains that no better move is available right now.

Press `H` to turn the Coach on or off. The setting is saved. The Coach only sees what a player at the table can see: your hand, the table, the discards and the score. It does not look at the other players' hands or at the stock; when it weighs drawing against taking the pile, it averages over the cards you have not seen. It looks ahead through the melds, layoffs and discards it can find and values melds, natural and mixed Canastas, red 3s, cards left in hand, the first-meld threshold, wild cards, and the risk that a discard lets the next opponent take the pile — higher when the pile is big and unfrozen, when they have melded that rank (more so near a Canasta), and lower when they would need a natural pair. A discarded wild or black 3 cannot be picked up. While the first meld is still pending, it treats high cards as threshold fuel and is reluctant to throw one away for a low card; near the end of the stock, it weighs the hand penalty more heavily.

## Rules

This is the Classic Canasta variant: two decks plus four jokers, partnerships, 11-card hands, first-meld thresholds, frozen and blocked piles, red-three bonuses, Canastas, going out, and play to 5,000 points. The game explains illegal moves such as blocked pile pickups, insufficient first melds, invalid meld composition, and discarding a card that could be laid off.

Card values are 5 for black 3s through 7s, 10 for 8s through Kings, 20 for Aces and 2s, and 50 for Jokers. Red 3s are bonus cards worth 100 each (800 for all four) when the team has melded, or −100 each when it has not. These values also count against a team for cards left in its hands.

Melds show coloured ranks, with jokers as stars and wildcards on the right; a canasta of seven or more cards shows a count. Taking the discard pile automatically uses the cards it needs from your hand — two matching natural cards, or one match and a wild when the pile is not frozen — and can add the top card to your team's matching meld. Stage cards first to choose them yourself. The stock and discard piles sit in the middle of the table and show only their cards — no counts — so you have to keep track, as at a real table.

The left score table shows each team's total and first-meld threshold. A scorecard appears after every hand with the full scoring breakdown; close it to deal the next hand. Red 3s are laid aside and replaced immediately after the deal and show in the team row, and the opening deal and opponent melds are animated. A wild or red 3 that froze the discard pile is shown turned at right angles in the pile. The first hand starts with a random player, and the turn rotates after each hand.

![Hand scorecard](screenshot-scorecard.png)

No build step, network access or `fetch()` calls are used. three.js 0.180 comes from the `three.min.js` bundle Game Vibes keeps beside its games (`../three.min.js`); hosted on its own, the page loads the identical copy in this repository instead. The same `index.html` runs from `file://` in Game Vibes and from static hosting such as GitHub Pages. Game Vibes passes the desktop palette in the URL; the browser version uses a built-in light or dark fallback.

## License

MIT. See [LICENSE](LICENSE).
