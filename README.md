# Century 3.0 — integrated testing build
Testing only. Public 2.1.2 remains unchanged. Deploy all game assets at the Century-Testing root, including icons. Do not deploy rollback-sw.js as sw.js except during rollback.

New: premium redesign, local QR generation (MIT QR library), room invitation links, PWA manifest and icons, scoped offline shell, install prompt. Invitation links prefill the room code; player explicitly joins. No public rooms or host migration. No new paid services.

Updates: the service worker uses the browser's normal waiting lifecycle; close all windows/tabs of this app and reopen after finishing matches. No forced update or mid-match reload. Change cache version for every deployment. First successful online installation required for offline play. PeerJS is external and multiplayer needs internet.

Rollback: deploy approved 2.1.2 assets and copy rollback-sw.js to sw.js at the same scope. Keep that cleanup worker available for returning clients; verify refresh and stats preservation. Do not clear localStorage. Rollback is not browser-tested.

Tests: node regression-23.cjs; node security-28.cjs; node stress-25.cjs; node test-invite.cjs. Node simulation does not validate actual browsers, camera QR scanning, PWA install, service worker lifecycle or WebRTC. Founder and independent audit required before public release.

Audit revision test3: incoming guest state validation, escaped rendering and CSP; individual 60-second reconnect windows, duplicate live-peer rejection, no token rotation on same-peer live replacement, connection cap and rejected-join cleanup; human timer never calls SHOW; isolated testing history/name/scorekeeper keys (production legacy keys unchanged); departed SHOW name and starter rotation preserved; unique trimmed player names and consistent room alphabet. PeerJS SRI remains pending because CDN bytes could not be retrieved. Run `node test-audit.cjs` for targeted checks. Browser CSP, actual network, duplicate tabs, QR and offline installation still need real testing. Testing storage starts separately; previously shared history is not migrated or deleted.
