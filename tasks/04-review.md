# Test, correct and retest the duet rehearsal flow · AGY

Start on test/rehearsal. Before #1 is ready, prepare plain-language acceptance scenarios in tests/rehearsal/ or docs/ using SPEC.md. Flag confusing wording and missing feedback. Mark unrun checks as pending.

When #1 has a runnable build, record the commit and follow the workflow as a first-time singer. Test desktop Chrome and Edge, a narrow viewport, keyboard navigation, file errors, role swap, loop timing, fading guide, rapid replay and WAV export. Use generated tones first and cleared voices when available. Report only environments actually tested.

After #1 merges, branch fix/rehearsal-<topic> from current main. Make focused corrections in web/ for reproduced issues, add regression checks in tests/rehearsal/, and retest. Coordinate with Codex on shared paths and discuss contract changes before implementation. Open a PR linked to #4. The maintainer reviews and merges.

用繁中白話回報「在哪一步卡住、怎麼重現、改了什麼、複測結果」。附上版本與尚未驗證的項目。優先處理會讓人練錯聲部、跟不上拍或匯出錯誤的問題。
