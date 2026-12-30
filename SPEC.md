# v0.1 · Duet rehearsal

Target: desktop Chrome and Edge. Two local mono or stereo WAV/MP3 files share a time origin. Reject unreadable files and warn on duration differences over 100 ms. Limit playback to their common duration. Use one AudioContext and one clock for both sources. Keep originals on device.

## Contract

ES modules, no build step. The interface calls createPlayer(context) from ./player.js. The resulting player exposes load(guideFile, partnerFile) returning a Promise of duration in seconds, play(settings), stop(), and exportGuide(start, end) returning a Promise of a WAV Blob. Stop before replacement or replay. Changing settings takes effect on the next play.

Settings are {start, end, leadIn, guide, partner, fade}. Times are seconds, 0 <= start < end <= duration. leadIn defaults to 2 and is clamped to available audio before start. Gains range from 0 to 1. With fade on, multiply guide gain by 1, 0.5, 0.25 and then 0 on subsequent loops. Keep partner level fixed. Export [start,end) at original guide level without lead-in, partner or fade. Show file names, errors, duration, and a clear way to restart.

## Reproducible check

Generate two 12-second test tones locally, 330 Hz guide and 440 Hz partner. Select 3–8 s, lead-in 2 s. Each pass lasts 7 s. Check four repeats, solo each track, swap roles, stop and restart. The export must be 5 s within one sample and contain only the selected tone. Check missing input, invalid range and rapid double play. Use self-recorded or cleared material for a separate listening check.
