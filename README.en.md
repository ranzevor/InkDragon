# Ink Dragon

[简体中文](README.md) · English

[![Source 0.3.0](https://img.shields.io/badge/source-0.3.0-813622)](package.json)
[![Code Apache-2.0](https://img.shields.io/badge/code-Apache--2.0-235955)](LICENSES/Apache-2.0.txt)
[![Art and docs CC BY 4.0](https://img.shields.io/badge/art%20%26%20docs-CC%20BY%204.0-9A531F)](LICENSES/CC-BY-4.0.txt)

![An ink dragon descends past a red sun to meet a koi leaping above the clouds](game/scroll.webp)

Drag to draw a dragon. Bring its head back across its body to catch the koi inside the loop. Choose **逐日十二卷** to guide koi through the gates and chase the rays of the sun. Choose **追月十二卷** to light lanterns, play bronze bells and draw with a second dragon reflected in the lake.

Ink Dragon is a single-player web game with a Simplified Chinese interface. Each journey has twelve chapters. The timer starts on your first stroke in each chapter. The current source version is [0.3.0](package.json).

## Play locally

Use Git and Node.js 22.15.0 or later. The game and local server have no package dependencies.

```sh
git clone https://github.com/ranzevor/InkDragon.git
cd InkDragon
npm start
```

Open [the game](http://127.0.0.1:8080/) in a modern browser with Canvas 2D, Pointer Events and Web Audio. Choose **逐日十二卷** or **追月十二卷**. If port 8080 is busy, run `node tools/serve.js 0` and use the address printed in the terminal.

For your first stroke in **逐日十二卷**, follow the dotted circle around both koi in the middle. A single koi earns 100 points. Catch both together for 400. A golden dragon retraces a successful loop.

The diamonds below the timer mark your chapter. When time runs out, **重试本卷** restores the score, catches, best combo and strokes you had at the start of that chapter. You keep any seals you earned. Choose **从头开始** to start the journey over.

## Chasing the sun

| Chapter | Time | Goal |
| --- | --- | --- |
| 游鳞 · Shoal | 30 s | Catch 9 koi. Group catches and quick successive loops increase your score. |
| 惊澜 · Rapids | 32 s | Catch 13 koi. Enclosing a black vortex costs 3 seconds and cancels the catch. |
| 连枝 · Bound Together | 32 s | Enclose both koi at the ends of a golden thread. Catch five pairs. |
| 流霞 · Sunset | 34 s | Catch eight koi one at a time, alternating red and gold. Start with red. |
| 护莲 · Lotus Pond | 35 s | Catch six koi without enclosing the lotus blossoms they circle. |
| 回风 · Whirlwind | 36 s | Follow each arrow clockwise or counterclockwise to catch six koi. |
| 跃门 · Dragon Gates | 42 s | Close the loop as a golden koi lights up under its gate. Catch two waves of four. |
| 织锦 · Brocade | 34 s | Catch four trios. Enclose the red, gold and silver koi on each thread together. |
| 拾阳 · Rays | 39 s | Follow the path to light nine rays of sunshine, one per loop. |
| 扶摇 · Updraft | 38 s | Follow each arrow and enclose both ends of a thread. Catch five pairs. |
| 龙庭 · Dragon Court | 44 s | Follow the arrows and catch nine koi one at a time, cycling through red, gold and silver. |
| 逐日 · Eclipse | 25 s | Catch 3 golden koi to clear the vortices. Close a loop around the outer edge of the sun. |

## Chasing the moon

| Chapter | Time | Goal |
| --- | --- | --- |
| 点灯 · Lanterns | 32 s | Enclose a lantern and the red koi swimming around it in the same loop. Light all five lanterns. |
| 镜湖 · Mirror Lake | 34 s | The reflected dragon mirrors your stroke. Catch all six pairs of koi by drawing on either side of the lake. |
| 北斗 · Big Dipper | 32 s | Light seven stars in order, from the bowl to the handle. |
| 流萤 · Fireflies | 35 s | Enclose a lantern and both of its silver koi together. Release five lanterns. |
| 潮生 · Rising Tide | 38 s | Collect eight pearls while the shells are open, before the golden arcs fade. |
| 对影 · Twin Reflections | 39 s | Catch six mirrored pairs. Leave the lotus blossoms on both banks untouched. |
| 弦歌 · Five Bells | 48 s | Read the score from left to right. Circle one bell per note to play all twelve notes. |
| 河汉 · Milky Way | 36 s | Trace the constellation in order. A loop on either side lights a pair of stars. Light six pairs. |
| 渔火 · Fishing Lights | 35 s | Circle a lantern and its red koi on either bank to send up two lanterns. Release four pairs. |
| 晦明 · Light and Shade | 38 s | Catch six pairs, one per loop. Alternate silver and gold, starting with silver. |
| 潮镜 · Tidal Mirror | 40 s | Collect six mirrored pairs of pearls as the shells open. Avoid vortices on both sides. |
| 衔月 · Moon Bearer | 35 s | Circle the five glowing pearls on the moving dragon in order, one per loop. Once the moon splits, draw around the outside of either half. |

In Mirror Lake, catch two pairs together for 1,280 points. One pair earns 320. A vortex on either side cancels the catch, breaks your combo and costs three seconds.

## Practice and seals

Open **印谱研习**, select a journey and pick any of the 24 chapters to practice without a timer. Vortices still break combos. Only timed journeys update records and unlock the sixteen seals.

| Journey | Seals |
| --- | --- |
| Sun | **丰收** Catch at least three in one loop. **行云** Reach a six-hit combo. **澄波** Clear Rapids without a vortex penalty. **破晓** Complete the journey. |
| Sun | **并蒂** Clear Bound Together. **惜花** Clear Lotus Pond cleanly. **登门** Clear Dragon Gates. **乘风** Clear Updraft cleanly. |
| Moon | **流灯** Light all five lanterns within 20 seconds. **重影** Catch two or more pairs at once in Mirror Lake. **清辉** Clear Moon Bearer without a vortex penalty. **望舒** Complete the journey. |
| Moon | **星罗** Clear Big Dipper. **知音** Play Five Bells without a wrong note. **两岸** Clear Fishing Lights. **静澜** Clear Tidal Mirror cleanly. |

For a clean chapter, avoid all vortices and score on every loop that encloses a target. Empty loops are fine. In Five Bells, a wrong note leaves the score at the same note so you can try again.

## Controls and keepsakes

If the tail slides past the start of your stroke, try a smaller loop. Keep drawing after each catch or lift and start elsewhere.

- **Mouse or touch** — Hold and drag. Release to lift the brush.
- **Keyboard** — Move with the arrow keys or WASD. Space toggles drawing, Esc pauses, M toggles audio and F toggles fullscreen.
- **Keepsake** — After catching a koi on a timed journey, choose **本局画笺** on the results screen. Use **换印** to cycle through unlocked seals or leave the paper unsigned. Select **保存画笺** to save a 1200 × 1600 PNG based on your largest group catch.

## Challenges, the gallery and leaderboards

Open 每日一卷 · 无尽画卷 from the title screen. Daily trials rotate at midnight in Beijing. Only clears before the next reset count towards the daily best. Endless play alternates between the two journeys, cycling through eighteen formations. Time drops by five percentage points every three rounds down to 65% of the base limit, rounded up to whole seconds. A timeout ends the run. The bonus condition rewards a clean clear (+800), doubles the time bonus, or adds 100 per final combo step after the first.

In 藏画阁, 2, 6, 10 and 16 seals unlock four cosmetic dragon styles. When a scored run ends with a keepsake, the latest six are kept locally. Play the featured stroke with the last sixteen notes. Position controls pitch, with high strokes an octave up. The bell chapter follows its score. Reduced motion keeps the painting still during playback.

Your browser stores personal bests, seals, keepsakes, dragon choice and sound preference. Reloading ends the run. In supported Bilibili Toy environments, submit a daily clear, endless score or main journey combo from the result screen. The first board resets daily. The other two are all-time boards. Use 同步云存档 in 天下龙榜 on each device to merge best scores, highest round cleared and seals with your signed-in account. Keepsakes and preferences stay on this device.

Sync keeps the higher record for each score and combines seals. It checks the cloud copy after writing and prompts you to retry if progress keeps changing. Finish syncing on the first device before syncing on the next. Reopen the gallery to see keepsakes just saved in another tab.

## Hosting and development

Serve the contents of [game](game/) together at the root of a static site. Load `index.html` over HTTP or HTTPS and serve `.js` files with a JavaScript MIME type.

| Task | Entry point |
| --- | --- |
| Change loop detection, timing or scoring | [Rules](game/rules.js) · [Moon objectives](game/moon.js) · [Scores and seals](game/records.js) |
| Change challenges, gallery and platform features | [Rotation](game/challenge.js) · [Gallery](game/gallery.js) · [UI](game/pavilion.js) · [Online](game/online.js) |
| Change the chapter order and challenges | [Chapters](game/chapters.js) · [Formations and catches](game/formations.js) · [Gates, stars and bells](game/ornaments.js) |
| Work on input, menus or artwork | [Interaction](game/main.js) · [Scene](game/scene.js) · [Dragon](game/dragon.js) · [Fish and ink](game/ink.js) |
| Change night scenes, sound or keepsakes | [Moonlit scenes](game/moonlight.js) · [Sound](game/music.js) · [Keepsake](game/scroll.js) · [Host integration](game/host.js) |
| Check changes | Run `npm test` at the repository root and play through the relevant steps in [Contributing](CONTRIBUTING.md). |
| Report an issue | [Gameplay issues](https://github.com/ranzevor/InkDragon/issues/new/choose) · [Private security reports](SECURITY.md) |

## License

Code is under [Apache-2.0](LICENSES/Apache-2.0.txt). Art and documentation are under [CC BY 4.0](LICENSES/CC-BY-4.0.txt). See [LICENSE](LICENSE) for scope and attribution.
