# Camp Nou Kingdom Website

诺坎普国国王的工作室官方网站（V0.0.1）。

黑金配色的轻量级静态官网，用于 TapTap 厂商资料填写与已公开游戏作品展示。

## 本地预览

```bash
python -m http.server 4173
# 浏览器打开 http://127.0.0.1:4173
```

## 目录

- `index.html`：唯一入口页面
- `assets/css/style.css`：全部样式
- `assets/js/app.js`：导航、导航菜单、主题字形、游戏列表渲染、表单与动效
- `assets/img/`：原创 SVG 图形（王冠、7/10 字符、球场线条）
- `config/site.json`：工作室名称、口号、简介、联系方式等文案
- `config/games.json`：已公开作品数据（空数组即空状态）
- `docs/`：需求、UI、测试、自审、维护说明、版本归档

## 维护原则

游戏作品只能在 `config/games.json` 中维护，且只填写 TapTap 已公开发布的作品。未公开项目不得加入，不得编造游戏数据。

详细信息见 `docs/游戏信息维护说明.md`。
