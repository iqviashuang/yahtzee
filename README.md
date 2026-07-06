# 快艇骰子计分器 / Yahtzee Scorekeeper

真骰子玩，网站算分。最多支持 **8 人**，规则为标准美式 Yahtzee（含 Joker 规则）。

## 功能

- 输入最终 5 个骰面 → 自动算分 → 选择类别填表
- 智能类别列表 + 最高分推荐
- 建议回合顺序（可手动切换玩家）
- 撤销上一手
- 中英双语切换
- 音效（可静音，偏好自动保存）
- 游戏结束：排名 + 明细 + 庆祝动画
- 进度自动保存到浏览器

## 本地运行

本项目是纯前端，无需 npm。请用本地 HTTP 服务器打开（`localStorage` 在 `file://` 下可能不可用）。

### 方法一：Python（推荐）

在项目目录打开终端，运行：

```bash
python -m http.server 8080
```

浏览器访问：<http://localhost:8080>

### 方法二：VS Code / Cursor

安装 **Live Server** 扩展，右键 `index.html` → “Open with Live Server”。

## 平板 / 手机

- **优先适配平板横屏**
- 手机竖屏可用，计分表可横向滑动

## 以后部署到网上（可选）

有 GitHub 账号后，可将整个文件夹上传到仓库，开启 **GitHub Pages** 即可生成免费网址，聚会时扫码打开。

## 文件结构

```
index.html      入口
css/app.css     样式（经典骰子桌游风）
js/main.js      界面与交互
js/scoring.js   计分与 Joker 规则
js/i18n.js      中英文案
js/storage.js   存档
js/sound.js     音效
```
