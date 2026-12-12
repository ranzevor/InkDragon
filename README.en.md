# Ink Dragon

[简体中文](README.md) · English

[![Source 0.1.0](https://img.shields.io/badge/source-0.1.0-813622)](package.json)
[![Code Apache-2.0](https://img.shields.io/badge/code-Apache--2.0-235955)](LICENSES/Apache-2.0.txt)
[![Art and docs CC BY 4.0](https://img.shields.io/badge/art%20%26%20docs-CC%20BY%204.0-9A531F)](LICENSES/CC-BY-4.0.txt)

![An ink dragon descends past a red sun to meet a koi leaping above the clouds](game/scroll.webp)

Drag to draw a dragon. Bring its head back across its body to catch the koi inside the loop. In the last chapter, every successful catch returns as a golden dragon tracing your own stroke back to the sun.

Ink Dragon is a single-player web game with a Simplified Chinese interface. Each chapter starts its timer on the first stroke. The current source version is [0.1.0](package.json).

## Play locally

Use Git and Node.js 22.15.0 or later. The game and local server have no package dependencies.

```sh
git clone https://github.com/ranzevor/InkDragon.git
cd InkDragon
npm start
```

Open [the game](http://127.0.0.1:8080/) in a modern browser with Canvas 2D, Pointer Events and Web Audio. Select **开始游戏** to play. If port 8080 is busy, run `node tools/serve.js 0` and use the address printed in the terminal.

For your first stroke, follow the dotted circle around both koi in the middle. A single koi earns 100 points. Catch both together for 400. A golden dragon retraces a successful loop.

## Three chapters

| Chapter | Time | Goal |
| --- | --- | --- |
| 游鳞 · Shoal | 30 s | Catch 9 koi. Group catches and quick successive loops increase your score. |
| 惊澜 · Rapids | 32 s | Catch 13 koi. Enclosing a black vortex costs 3 seconds and cancels the catch. |
| 逐日 · Eclipse | 25 s | Catch 3 golden koi to clear the vortices. Close a loop around the outer edge of the sun. |

If the tail slides past the start of your stroke, try a smaller loop. Keep drawing after each catch or lift and start elsewhere.

- **Mouse or touch** — Hold and drag. Release to lift the brush.
- **Keyboard** — Move with the arrow keys or WASD. Space toggles drawing, Esc pauses, M toggles audio and F toggles fullscreen.
- **Keepsake** — After at least one catch, choose **本局画笺**, then **保存画笺** on the results screen to save a 1200 × 1600 PNG based on your largest group catch.

Your browser stores your high score and sound preference. Reloading ends the current run.

## Hosting and development

Serve the contents of [game](game/) together at the root of a static site. Load `index.html` over HTTP or HTTPS and serve `.js` files with a JavaScript MIME type.

| Task | Entry point |
| --- | --- |
| Change loop detection, timing or scoring | [Rules](game/rules.js) |
| Work on input, menus or artwork | [Interaction](game/main.js) · [Scene](game/scene.js) · [Dragon](game/dragon.js) · [Fish and ink](game/ink.js) |
| Change the soundtrack or keepsake | [Sound](game/music.js) · [Keepsake](game/scroll.js) |
| Check changes | Run `npm test` at the repository root and play through the relevant steps in [Contributing](CONTRIBUTING.md). |
| Report an issue | [Gameplay issues](https://github.com/ranzevor/InkDragon/issues/new/choose) · [Private security reports](SECURITY.md) |

## License

Code is under [Apache-2.0](LICENSES/Apache-2.0.txt). Art and documentation are under [CC BY 4.0](LICENSES/CC-BY-4.0.txt). See [LICENSE](LICENSE) for scope and attribution.
