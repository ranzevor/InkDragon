# 墨龙 · 逐日

简体中文 · [English](README.en.md)

[![Source 0.1.0](https://img.shields.io/badge/source-0.1.0-813622)](package.json)
[![Code Apache-2.0](https://img.shields.io/badge/code-Apache--2.0-235955)](LICENSES/Apache-2.0.txt)
[![Art and docs CC BY 4.0](https://img.shields.io/badge/art%20%26%20docs-CC%20BY%204.0-9A531F)](LICENSES/CC-BY-4.0.txt)

![水墨巨龙从朱日下探出头来，与跃出云海的锦鲤相望](game/scroll.webp)

按住鼠标或用手指拖动，笔下就会游出一条龙。让龙首碰回龙身，把锦鲤圈在里面。最后一卷，先前画出的每一个成功收鲤的圈都会化作金龙，飞回太阳。

《墨龙》是一款单人网页游戏，游戏界面为简体中文。三卷共用一支笔，每卷首次落笔才开始计时。当前源码版本为 [0.1.0](package.json)。

## 开始游戏

准备好 Git 和 Node.js 22.15.0 或更高版本，在终端执行以下命令。游戏与本地服务均无须安装依赖。

```sh
git clone https://github.com/ranzevor/InkDragon.git
cd InkDragon
npm start
```

用支持 Canvas 2D、Pointer Events 与 Web Audio 的现代浏览器打开 [本地游戏](http://127.0.0.1:8080/)，选择「开始游戏」。如果 8080 端口已占用，运行 `node tools/serve.js 0`，打开终端显示的网址。

第一笔试着沿虚线把正中两条锦鲤一起围住。单独收一条得 100 分，两条一起收得 400 分。看到金色龙影，就说明这一圈收到了鱼。

## 三卷玩法

| 画卷 | 时限 | 目标 |
| --- | --- | --- |
| 游鳞 | 30 秒 | 收满 9 尾锦鲤。一次多圈几条，或连续收鲤，都能提高得分。 |
| 惊澜 | 32 秒 | 收满 13 尾。圈内有黑色墨涡会扣 3 秒，这一圈也收不到鱼。 |
| 逐日 | 25 秒 | 收齐 3 尾金鲤，让墨涡消散，再沿日轮外侧合圈。 |

龙身长度有限。尾巴快追上落笔处时，收小一点再合圈。每次成功合圈后，可以继续拖动画下一个圈，也可以抬手换个地方起笔。

- **鼠标和触屏**　按住拖动，松开抬笔。
- **键盘**　方向键或 WASD 移动，空格切换落笔和抬笔。Esc 暂停，M 切换声音，F 切换全屏。
- **本局画笺**　至少成功收鲤一次，结算时就能将单圈收鲤最多的笔迹保存为 1200 × 1600 像素的 PNG。

最高分与声音偏好保存在当前浏览器中。刷新页面会结束当局。

## 部署与开发

将 [game](game/) 目录中的文件放在同一静态站点根目录。入口是 `index.html`，服务端需要为 `.js` 文件提供 JavaScript 类型。请通过 HTTP 或 HTTPS 加载模块。

| 要做的事 | 从这里开始 |
| --- | --- |
| 修改合圈判定、时限与计分 | [游戏规则](game/rules.js) |
| 修改输入、菜单与画面 | [交互](game/main.js) · [场景](game/scene.js) · [龙身](game/dragon.js) · [鱼群与笔触](game/ink.js) |
| 调整琴音与画笺 | [声音](game/music.js) · [画笺](game/scroll.js) |
| 验证改动 | 在仓库根目录运行 `npm test`，再按[贡献指南](CONTRIBUTING.md)试玩相关操作 |
| 反馈问题 | [游戏问题](https://github.com/ranzevor/InkDragon/issues/new/choose) · [私密安全报告](SECURITY.md) |

## 许可

代码采用 [Apache-2.0](LICENSES/Apache-2.0.txt)，美术和文档采用 [CC BY 4.0](LICENSES/CC-BY-4.0.txt)。具体适用范围与署名见 [LICENSE](LICENSE)。
