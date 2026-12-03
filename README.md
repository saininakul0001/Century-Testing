# Century 2.0 complete distribution (beta)
Upload index.html, scorekeeper.html and privacy.html to the root of your GitHub Pages repository. No build required. PeerJS requires internet. Run `node test-engine.cjs` for 1,000 fresh engine simulations (Node 22). Results in test-results.json.

Implemented: 2–10 players, deck selection, original rules, NIL initial discard, bot difficulty, host controls, random starter, secure shuffle, turn countdown, themes, backs, fullscreen, avatars, match history and achievements, tournament points and cumulative-score tie breaker, rematch and 60-second guest reconnection.

Limitations: automatic host migration and QR joining are not implemented. Host can inspect or manipulate authoritative game state. Browser rendering and real network sessions have not been verified. Tests use 50-point elimination and alternating decks, not every host configuration. History is local, limited to 500 matches. Older records lack SHOW statistics. Timer uses local clock. Equal tournament scores after tie breaker share championship. No claim of formal legal compliance.

Experimental gameplay patch: 1000 match trials, 1500 move cap; 906 completed, 94 exceeded cap. Voice is experimental and not device tested. QR and host migration remain pending. Run node audit.cjs and node test-engine.cjs for reproducible tests.

Latest reconnect update: guest disconnection pauses play for 60 seconds; 1v1 timeout cancels the match, larger rooms offer host resolution. Host migration remains unsupported. Reconnection and voice require live testing. Included engine and audit results are from the earlier gameplay beta, not fresh reconnect tests. Free-to-play; external hosting/signaling service limits may apply.

## 2.3 testing candidate
Selection reconciliation, explicit move rejection, pending-action recovery and mobile hover corrections. Use matching versions on all devices. Node regression: `node regression-23.cjs`. Live multiplayer not verified.
