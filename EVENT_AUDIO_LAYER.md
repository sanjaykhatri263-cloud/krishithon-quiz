# KRISHITHON 2026 — Event sound layer

## Scope
- Separate `event-sfx.js` layer; original host MP3 recordings and `manifest.json` are not changed.
- No question text, options, answer keys, lifelines, timers, navigation, scoring, or participant records are modified.
- Original synthesized instrumental atmosphere and short cues are generated locally with Web Audio; no third-party track or external audio dependency is used.
- The existing host audio player has priority. The instrumental bed automatically ducks while a host clip is playing and fades back after speech.
- Separate header control: **कार्यक्रम ध्वनी चालू / बंद**. The existing **आवाज चालू / बंद** control remains dedicated to host recordings.

## Browser compatibility
- Uses standard Web Audio API with `webkitAudioContext` fallback.
- Audio context is created/resumed only after a participant gesture, respecting mobile autoplay restrictions.
- If Web Audio is unavailable, the quiz continues normally and only the optional atmosphere is unavailable.
- Ambient sound is low-volume by design; venue speaker levels should be checked before public use.

## Rollback
- Pre-change snapshot branch: `backup/pre-event-sfx-2026-12-07`.
- To disable without reverting code, switch off **कार्यक्रम ध्वनी** in the header.
- To fully revert the feature, restore `index.html` from the backup branch and remove `event-sfx.js` and this document. No original audio assets need restoration.
