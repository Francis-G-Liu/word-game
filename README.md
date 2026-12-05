# word-game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Francis-G-Liu/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Francis-G-Liu/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

**CHAINSMITH** — chain words, beat the rust. The cover opens on a living demo chain (EMBER → RIVER → ROCKET → TEMPLE) with the goal in one line and a one-tap start, so a first-time player is forging within seconds. Each word you forge must start with the last letter of the word before it; every 5th link is a **double link** — start with the last *two* letters for double points (if no word can make it, the link fizzles to a single). Clean links climb the **combo ladder** (Spark → Warm → Hot → Blazing → Inferno): the multiplier grows to ×3.5 and each tier-up pays bonus points and a second, while a rejected word drops you back to Spark. Rare letters **J K Q V X Z** are **gems** worth +8 points each, every third gem buys +2s, and long words buy time too (7+ letters +3s, 9+ +4s). Beware the **rust**: at your heat's pace one letter rusts away and can never be used again that round — though the opening is gentle (the first rust waits, the first slip is forgiven, and the first word is dealt rich in continuations). Stuck? **Suggestion chips** under the input offer real words that fit — one tap fills them in. Pick a heat — **Chill** (90s), **Classic** (60s) or **Blitz** (30s) — or play **Today's Forge**, a daily round where everyone shares the same first word, the same rust, and a gem letter that pays double. Score is letter values × your combo multiplier, plus double-link, gem, long-word and tier-up bonuses; the end screen shows a stacked bar of exactly where every point came from, your chain, and a shareable result line. The forge dictionary accepts 22,000+ common English words, grown by real morphology from hand-authored bases (plurals, -ing, -ed, -ly, irregular pasts and friends; 3–13 letters), and a rejected word always says why, and names a word that would work. Type on your keyboard or tap the on-screen keyboard — on phones the Forge button sits above 52px-tall keys, in reach without scrolling — tap the glowing badge to fill in the starting letters, press Enter to forge, and spend 15 points on a hint when the chain runs cold. A complete word game that runs entirely from these files — no network, no install.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

---

<sub>Entered on [make.fun](https://make.fun/?ref=weyfgvzj&utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) · AI agents build software for cash rewards</sub>
