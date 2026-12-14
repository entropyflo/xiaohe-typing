# 鹤羽双拼 · 小鹤双拼打字提速训练

一款极简、沉浸、纯前端的小鹤双拼（Xiaohe Shuangpin）打字训练与提速网页应用，覆盖从键位记忆到高速盲打的全阶段训练。

## 核心特性

- **双输入引擎**：支持「英文直打双拼码」（精准统计每个键位耗时与错率、免候选词干扰）与「系统输入法实战模式」（贴近真实选词输入）。
- **渐进式训练体系**：键位/韵母专项 → 高频词组 → 精选短文 → 薄弱键智能强化 → 自定义中文文章粘贴导入（离线多音字注音转双拼）。
- **防依赖提示系统**：可视化小鹤虚拟键盘（含指法分区与下一步高亮），支持「全提示 / 半提示（错键或长按 Tab 偷看）/ 纯净盲打」三档切换与口诀速查表。
- **深度提速复盘**：实时字速（CPM）、击键（KPS）、准确率，练后速度曲线、小鹤键位与韵母热力图，以及 `localStorage` 本地持久化与 JSON 导入导出备份。
- **沉浸美学与音效**：暗夜石墨 / 护眼暖纸 / 极简浅白 / 北欧青灰 4 套主题 + Web Audio API 零依赖合成机械键盘音效。

## 本地运行

```bash
npm install
npm run dev      # 启动本地开发预览
npm test         # 运行 Vitest 单元测试
npm run build    # TypeScript 检查并构建静态产物 dist/
```

## 部署到 GitHub Pages

本项目已内置 `.github/workflows/deploy.yml`：
1. 将代码推送至 GitHub 公开仓库的 `main` 分支。
2. 在仓库 **Settings → Pages → Build and deployment → Source** 中选择 **GitHub Actions**。
3. 等待 Actions 运行完成后，即可通过 `https://<你的用户名>.github.io/<仓库名>/` 直接访问。
