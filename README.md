# OM Radar

面向运营管理建模研究的论文索引与商业实践研究库。

## 本地打开

需要 Node.js 24 或更新版本。在本目录运行 `node serve.mjs`，打开终端显示的地址。用 `node update.mjs` 刷新可随网站一起发布的论文和媒体线索快照，浏览器也可直接检索 Crossref。

## 数据与筛选

- 论文覆盖 2015 年起的 Management Science、M&SOM、Marketing Science、POM、JOM、Operations Research、ISR，以及 AER、Econometrica、JPE、QJE 和 REStud。综合管理和经济期刊使用较严格的运营主题筛选。
- SSRN 通过 Crossref 的工作论文元数据检索指定作者，并校验作者名。追踪名单维护在 `sources.mjs`。Crossref 存在索引延迟，论文缺少摘要或采用作者名变体时可能漏收。
- 论文列表默认显示已识别建模方法的条目，按线上发表日期排序。引用排序使用 Crossref 计数。方法是元数据推断，摘要、期刊原文与可识别的公开全文各有独立入口。
- 商业实践经过人工初筛。每张卡片列出报道事实、建模切入点、相邻研究和初筛检索词。文献缺口是待验证的研究假设。自动抓取的 Reuters、FT、AP、财新和第一财经报道经 Google News RSS 进入待筛查线索。
- 浏览器默认开启打开时自动检索，成功后复用近 30 分钟的浏览器缓存。点击「更新论文」可立即请求新数据。周期性 GitHub Actions 更新另外维护站点快照。

## GitHub Pages

将本目录内容作为仓库根目录推送到 `main`。仓库的 **Settings → Pages → Build and deployment** 需选择 **GitHub Actions**。工作流会在推送、手动触发及每天约 09:23（北京时间）刷新和部署。GitHub 的任务排队可能影响实际运行时间。
