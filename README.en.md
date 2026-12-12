# Ink Dragon

[简体中文](README.md) · English

[![Source 0.1.0](https://img.shields.io/badge/source-0.1.0-813622)](package.json)
[![Code Apache-2.0](https://img.shields.io/badge/code-Apache--2.0-235955)](LICENSES/Apache-2.0.txt)
[![Art and docs CC BY 4.0](https://img.shields.io/badge/art%20%26%20docs-CC%20BY%204.0-9A531F)](LICENSES/CC-BY-4.0.txt)

![An ink dragon descends past a red sun to meet a koi leaping above the clouds](game/scroll.webp)

Drag to draw a dragon. Bring its head back across its body to catch the koi inside the loop. In **逐日三卷** your strokes fly back to the sun as golden dragons. In **追月三卷** you light lanterns and draw with a second dragon reflected in the lake.

Ink Dragon is a single-player web game with a Simplified Chinese interface. Choose either three-chapter journey. Each chapter starts its timer on the first stroke. The current source version is [0.1.0](package.json).

## Play locally

Use Git and Node.js 22.15.0 or later. The game and local server have no package dependencies.

```sh
git clone https://github.com/ranzevor/InkDragon.git
cd InkDragon
npm start
```

Open [the game](http://127.0.0.1:8080/) in a modern browser with Canvas 2D, Pointer Events and Web Audio. Choose **逐日三卷** or **追月三卷**. If port 8080 is busy, run `node tools/serve.js 0` and use the address printed in the terminal.

For your first stroke in **逐日三卷**, follow the dotted circle around both koi in the middle. A single koi earns 100 points. Catch both together for 400. A golden dragon retraces a successful loop.

## Chasing the sun

| Chapter | Time | Goal |
| --- | --- | --- |
| 游鳞 · Shoal | 30 s | Catch 9 koi. Group catches and quick successive loops increase your score. |
| 惊澜 · Rapids | 32 s | Catch 13 koi. Enclosing a black vortex costs 3 seconds and cancels the catch. |
| 逐日 · Eclipse | 25 s | Catch 3 golden koi to clear the vortices. Close a loop around the outer edge of the sun. |

## Chasing the moon

| Chapter | Time | Goal |
| --- | --- | --- |
| 点灯 · Lanterns | 32 s | Enclose a lantern and the red koi swimming around it in the same loop. Light all five lanterns. |
| 镜湖 · Mirror Lake | 34 s | The reflected dragon mirrors your stroke. Catch all six pairs of koi by drawing on either side of the lake. |
| 衔月 · Moon Bearer | 35 s | Circle the five glowing pearls on the moving dragon in order, one per loop. Once the moon splits, draw around the outside of either half. |

Catch two pairs together for 1,280 points. One pair earns 320. A vortex on either side cancels the catch, breaks your combo and costs three seconds.

## Practice and seals

Open **印谱研习** and pick any of the six chapters to practice without a timer. Vortices still break combos. Only timed journeys update records and unlock seals.

| Journey | Seals |
| --- | --- |
| Sun | **丰收** Catch at least three in one loop. **行云** Reach a six-hit combo. **澄波** Clear Rapids without a vortex penalty. **破晓** Complete the journey. |
| Moon | **流灯** Light all five lanterns within 20 seconds. **重影** Catch two or more pairs at once. **清辉** Clear Moon Bearer without a vortex penalty. **望舒** Complete the journey. |

## Controls and keepsakes

If the tail slides past the start of your stroke, try a smaller loop. Keep drawing after each catch or lift and start elsewhere.

- **Mouse or touch** — Hold and drag. Release to lift the brush.
- **Keyboard** — Move with the arrow keys or WASD. Space toggles drawing, Esc pauses, M toggles audio and F toggles fullscreen.
- **Keepsake** — After catching a koi on a timed journey, choose **本局画笺** on the results screen. Use **换印** to cycle through unlocked seals or leave the paper unsigned. Select **保存画笺** to save a 1200 × 1600 PNG based on your largest group catch.

Your browser stores separate high scores, seals and your sound preference. Your previous high score carries over to the sun journey. Reloading ends the current run.

## Hosting and development

Serve the contents of [game](game/) together at the root of a static site. Load `index.html` over HTTP or HTTPS and serve `.js` files with a JavaScript MIME type.

| Task | Entry point |
| --- | --- |
| Change loop detection, timing or scoring | [Rules](game/rules.js) · [Moon objectives](game/moon.js) · [Scores and seals](game/records.js) |
| Work on input, menus or artwork | [Interaction](game/main.js) · [Scene](game/scene.js) · [Dragon](game/dragon.js) · [Fish and ink](game/ink.js) |
| Change night scenes, sound or keepsakes | [Moonlit scenes](game/moonlight.js) · [Sound](game/music.js) · [Keepsake](game/scroll.js) · [Host integration](game/host.js) |
| Check changes | Run `npm test` at the repository root and play through the relevant steps in [Contributing](CONTRIBUTING.md). |
| Report an issue | [Gameplay issues](https://github.com/ranzevor/InkDragon/issues/new/choose) · [Private security reports](SECURITY.md) |

## License

Code is under [Apache-2.0](LICENSES/Apache-2.0.txt). Art and documentation are under [CC BY 4.0](LICENSES/CC-BY-4.0.txt). See [LICENSE](LICENSE) for scope and attribution.
