# 敲开它：四只小瓷兽

竖屏解压小游戏。敲碎外壳，扫掉浮土，用金漆描好裂缝，唤醒里面的小瓷兽。

| 外壳 | 里面 |
|---|---|
| 泥壳 | 青瓷小兽 |
| 冰壳 | 甜白玉兔 |
| 煤壳 | 窑变金蟾 |
| 夜岩 | 曜变小龙（隐藏款，集齐前三只后出现） |

在线试玩：https://littleyuan-64.github.io/knock-it-open/

## 本地运行

纯静态网页，不需要安装或构建，用浏览器打开 `index.html` 即可。

## 文件

| 文件 | 内容 |
|---|---|
| `js/game.js` | 玩法、画面、手势、结算卡。手感参数在开头的 `TUNE`，小兽和场景配置在 `KINDS` |
| `js/beast.js` | 小兽的造型 |
| `js/sound.js` | 实时合成的音效 |
| `js/three.js` | three.js 精简打包 |
| `css/font.css` | 内嵌的中文字体子集，新增文案后需要重新生成 |

改动脚本后，把 `index.html` 里的 `?v=2` 加一，避免玩家看到旧缓存。

## 第三方内容

- [three.js](https://github.com/mrdoob/three.js)，MIT 许可
- Noto Serif CJK SC，SIL Open Font License 1.1
