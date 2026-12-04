# Century 2.8 — audit-corrected build
Internal final acceptance build. Upload game files to Century-Testing root; keep public 2.1.2 unchanged. All devices should use matching versions.

Audit corrections: authenticated session replacement binds new connection before closing old; stale close ignored; random move tokens; pending-action feedback; valid preselection retained within round; speaking UI redraw only on change. Session key is a bearer credential: anyone possessing it can reclaim the seat. Host remains trusted.

Verified on this build: 14 JS syntax checks, 8 logic and 9 updated security assertions, Claude half-open simulated reconnect reproduction now recovers and ignores late close. Full independent suite not rerun. Real browser, voice, network switch and five-device tests pending. No paid services added.
