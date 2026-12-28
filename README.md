# 敲开它：青瓷小兽

竖屏解压小游戏。敲碎泥壳，扫掉浮土，用金漆描好裂缝，唤醒里面的青瓷小兽。

在线试玩：https://littleyuan-64.github.io/knock-it-open/

## 本地运行

纯静态网页，不需要安装或构建，用浏览器打开 `index.html` 即可。

## 文件

| 文件 | 内容 |
|---|---|
| `js/game.js` | 玩法、画面、手势、结算卡。手感参数在开头的 `TUNE` |
| `js/beast.js` | 小兽的造型 |
| `js/sound.js` | 实时合成的音效 |
| `js/three.js` | three.js 精简打包 |
| `css/font.css` | 内嵌的中文字体子集，新增文案后需要重新生成 |

## 第三方内容

- [three.js](https://github.com/mrdoob/three.js)，MIT 许可
- Noto Serif CJK SC，SIL Open Font License 1.1
