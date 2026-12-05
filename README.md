# word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Francis-G-Liu/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Francis-G-Liu/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**CHAINSMITH** — forge a chain of words before the rust eats your letters. Each word you forge must start with the last letter of the word before it (EMBER → RIVER → ROCKET → TEMPLE). Every 5th link is a **double link**: start with the last *two* letters for double points (if no word can make it, the link fizzles to a single). And beware the **rust**: at your heat's pace one letter rusts away and can never be used again that round — though the first rust waits, so you can forge your opening chain in peace. The title screen teaches all three twists at a glance with worked tile examples. Pick a heat — **Chill** (90s), **Classic** (60s) or **Blitz** (30s); each forged word adds +2s, a rejected word costs −2s and breaks your streak. Score is letter values × your chain multiplier (up to ×3), with bonuses for long words; your best score per heat is remembered, and the end screen breaks your score down — raw letter points, multiplier peak, double links, longest chain — before handing you a shareable result line to copy. The forge dictionary accepts 22,000+ common English words, grown by real morphology from hand-authored bases (plurals, -ing, -ed, -ly, irregular pasts and friends; 3–13 letters), and a rejected word always says why, and names a word that would work. Type on your keyboard or tap the on-screen keyboard — on phones the Forge button sits above 52px-tall keys, in reach without scrolling — tap the glowing badge to fill in the starting letters, press Enter to forge, and spend 15 points on a hint when the chain runs cold. A complete word game that runs entirely from these files — no network, no install.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=weyfgvzj&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
