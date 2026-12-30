# VocalSplit Studio

Learn the harmony in a duet. Loop a phrase, hear your part alone, then bring the other singer back in.

**Planning preview · 專案籌備中** — This repository contains the v0.1 specification and task briefs. Audio processing and playback are planned.

## First milestone

Bring two aligned vocal files into a local browser player. Loop a line with a short lead-in. Let the guide fade across repeats while the partner stays audible. Export the guide excerpt as WAV. No model download or server required for this milestone.

第一版以兩條已分離的人聲為起點。先獨聽自己要練的聲部，逐輪降低導唱音量，再跟另一位歌手合唱。使用者自己指定導唱與搭檔，聲部可互換。

## Roadmap

- **0.1** Local duet player, A/B loop, guide fade and excerpt export.
- **0.2** Optional local vocal extraction and two-singer separation, subject to benchmark and licensing review. [Stem Fission](https://github.com/facebookresearch/stem-fission) produces a combined vocal stem. Separating two singers requires a second model.
- **Later** Pitch guide and piano playback if pitch accuracy is adequate during overlaps.

See [interface and acceptance criteria](SPEC.md), [work packages](tasks/) and [contributor instructions](AGENTS.md). Code is MIT licensed. Third-party weights and recordings are separate.
