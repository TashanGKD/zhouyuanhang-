# 周远航 · 个人主页（2026.12 更新）

一个零依赖、无需构建的静态个人主页。设计概念是 **「科研档案 × 编辑设计」**：暖纸底色、墨绿、朱砂与深青，中文标题用宋体气质，英文标题和数字用 Instrument Serif，配一张可交互的「自旋链 / 纠缠」概念图。

当前内容以 **从自旋链，到智能体** 为主线，把量子多体计算、AI for Science 与科学验证智能体、三项 AI 动手实践，以及他山科学智能社区的从 0 到 1 创业经历，组织成一份可读的个人档案。

---

## 1. 直接预览

**线上地址：** [https://tashangkd.github.io/zhouyuanhang-/](https://tashangkd.github.io/zhouyuanhang-/)

**扫码访问：**

<img src="qr/zhouyuanhang-homepage-qr-card.jpg" width="360" alt="扫码访问周远航个人主页">

纯二维码（PNG / SVG）与高清卡片都在 [`qr/`](qr/) 目录。

在工作区根目录运行：

```powershell
python -m http.server 8787 --bind 127.0.0.1
```

然后打开 [http://127.0.0.1:8787/](http://127.0.0.1:8787/)。

也可以直接双击 `index.html`，页面视觉与大部分交互都能工作；为了剪贴板、字体缓存等体验，仍建议用本地服务器或部署后的地址预览。

---

## 2. 目录结构

```text
index.html                  单页主页（所有文案都在这里）
404.html                    匹配风格的 404 页面
assets/
  css/fonts.css             自托管字体声明（由 tools/fetch-fonts.mjs 生成）
  css/styles.css            设计令牌、布局、响应式与动效
  js/main.js                主题、菜单、滚动高亮、复制邮箱、Canvas 概念图
  fonts/                    字体文件与 SIL OFL 许可文本
  icons/                    favicon.svg、apple-touch-icon.png
  img/portrait.{jpg,webp}   讲座现场肖像（裁切与调色）
  img/og-cover.jpg          社交分享封面（1200×630）
site.webmanifest            PWA / 图标清单
robots.txt                  允许搜索引擎抓取
.nojekyll                   GitHub Pages 跳过 Jekyll
tools/fetch-fonts.mjs       字体下载与中文标题字形子集化脚本
qr/                          线上二维码资源（纯码 PNG/SVG、品牌卡片 JPG/PNG）
个人简历/                   原始简历材料（仅本地保留，已被 .gitignore 排除）
```

---

## 3. 当前版本包含什么

- **Hero**：姓名、定位句「从自旋链，到智能体」、核心经历、主 CTA、可交互的自旋—纠缠概念图。
- **研究信念带**：引用 2026.10.30 国科大「悟理书院」讲座中的判断，建立整页的价值主张。
- **研究与实践中三个板块**：量子多体计算；AI for Science 与科学验证智能体（含 Agentic RL 对照实验、DeepSeek Harness 解释插件、OpenAI 技术生态案例研究）；技术转移与产学研。
- **论文**：两篇 SCI 二区论文，含完整作者、卷期、DOI 链接，本人姓名高亮。
- **经历**：教育、荣誉、实践时间线、工具箱。
- **动态**：2026.10.30 悟理书院讲座、他山科学智能社区、最佳组织者奖。
- **关于**：个人叙事、讲台现场肖像、当前研究议程与社区角色。
- **联系**：邮箱一键复制、公开链接、页脚。
- **交互**：深浅色主题记忆、移动端全屏菜单、滚动进度条、导航高亮、滚动显现、邮箱复制与无障碍提示。
- **工程**：语义化 HTML、键盘可操作、`prefers-reduced-motion` 降级、响应式 320 / 390 / 768 / 1440 / 1920 检查、自托管字体、无第三方追踪脚本。
- **质量检查**：已用 axe-core 对桌面浅色、桌面深色、手机浅色、320px 小屏与 404 页面做自动审计，违规数为 0。

---

## 4. 修改内容时看这里

- **改文案**：编辑 `index.html`。所有内容都集中在各个 `<section>` 中，并带有注释分隔。
- **改配色 / 间距 / 字体**：编辑 `assets/css/styles.css` 顶部的 `:root` 与 `:root[data-theme="dark"]` 令牌。全站颜色基本都由变量控制。
- **新增中文标题用字**：Noto Serif SC 只打包了页面中出现过的汉字（约 205 KB；全部字体合计约 300 KB）。如果以后在标题、引文、关于段落等衬线文字里加入了新字，可以运行一次：

  ```powershell
  node tools/fetch-fonts.mjs
  ```

  没有运行也不会出现乱码，新字会自动回退到系统宋体；运行后视觉会更统一。

- **替换头像**：替换 `assets/img/portrait.jpg` 与 `portrait.webp`（当前为 830×1037，约 4:5）。
- **替换分享图**：替换 `assets/img/og-cover.jpg`，保持 1200×630。
- **改主题默认值**：在 `index.html` 头部内联脚本中，默认跟随系统；用户手动切换后会写入 `localStorage` 的 `yh-theme`。

---

## 5. 部署到 GitHub Pages

当前站点已部署：

- **仓库**：<https://github.com/TashanGKD/zhouyuanhang->（public）
- **Pages 来源**：`main` 分支根目录，`.nojekyll` 跳过 Jekyll
- **线上地址**：<https://tashangkd.github.io/zhouyuanhang-/>
- **二维码**：<https://tashangkd.github.io/zhouyuanhang-/qr/zhouyuanhang-homepage-qr.png>

由于 `TashanGKD` 组织当前是 GitHub Free 计划，私有仓库不支持 Pages，因此本仓库为公开状态；仓库内只有站点文件，没有简历或私人资料。

以后更新站点时，将变更推送到 `main` 即可触发 Pages 自动重新构建。若迁移到新仓库：将除 `个人简历/`、`.work/`、`.dsh-acl-recovery/` 外的公开文件推送到 `main`，在 **Settings → Pages** 选择 **Deploy from a branch**，分支 `main`，目录 `/ (root)`。上线后把 `index.html` 中 `og:image` 的 `content` 改为完整 URL。

> 隐私提醒：`个人简历/`、`.work/`、`.dsh-acl-recovery/` 已被 `.gitignore` 排除。请保持这些目录不被提交，也不要使用 `git add -f` 强制加入。

---

## 6. 隐私与事实来源

**没有公开的内容**：手机号、年龄、性别、身份证/证件原图、详细住址、原始简历文件。

**公开的联系方式**：只有邮箱 `zhouyuanhang21@mails.ucas.ac.cn`，以及国科大物理学院报道、他山科学智能社区官网、两篇论文的 DOI。

**事实来源**：

- 主要来自最新版 `D:\个人简历\周远航简历-科研20261228.docx`；早期经历、两篇论文与部分背景沿用《周远航简历-科研20261026.docx》与《周远航简历-就业20260610.docx》。
- 两篇论文的题名、卷期、作者顺序与 DOI 通过 Crossref 核对。
- 「他山协会副社长」、2026.10.30 讲座信息来自国科大物理学院 2026-11-04 报道：  
  <https://physics.ucas.edu.cn/index.php/en/xyxw/7036-2026-2028>
- 头像使用你提供的讲台现场照片，裁切为约 4:5 构图并做了轻微暖调处理，没有做双色或黑白处理，也未使用身份证照片。

**建议本人确认的细节**：

1. 两篇论文是否都标注为「SCI 二区」，分区年份与口径可按本人习惯调整。
2. 「曾为腾讯混元团队提供科学问题」是否保留在公开页面，以及是否需要补充具体形式或时间。
3. 三项 AI 实践（Agentic RL、DeepSeek Harness 解释插件、OpenAI 技术生态案例）是否有可公开的仓库、安装包或演示链接。
4. 是否补充 GitHub、Google Scholar、ORCID、ResearchGate、LinkedIn 等公开链接。
5. 头像目前标注为「ON STAGE / YUANHANG ZHOU」；如果希望写明拍摄活动与日期，可再补充。
6. 他山科学智能社区目前链接到 <https://community.tashan.ac.cn/>；如需改为其他官方入口或加入社区标志，可替换。

---

## 7. 字体与许可

- **Noto Serif SC**（中文标题、引文）— SIL Open Font License 1.1
- **Instrument Serif**（英文标题与数字）— SIL Open Font License 1.1
- **Manrope**（拉丁文正文与界面）— SIL Open Font License 1.1
- **IBM Plex Mono**（标签、元信息、代码感文字）— SIL Open Font License 1.1

许可全文位于 `assets/fonts/licenses/`。

---

## 8. 当前版本之后，可以一起定的事

**信息增补**

- 公开版 PDF 简历（可做一页脱敏版本放到站内）；
- GitHub / Scholar / ORCID 等学术主页链接；
- 三项 AI 实践的仓库、安装包、截图或演示链接；
- 他山科学智能社区的公开介绍、活动照片或项目页；
- 论文的 Google Scholar / ORCID 入口。

**模块增减**

- 新增「AI 实践 / Selected AI Work」独立版块或二级页，把三项实践展开为带截图的案例；
- 新增「写作 / Notes」，放 AI4S、Agent、科研方法相关的短文章；
- 如果近期动态较少，可把「动态」并入「关于」，缩短页面；
- 如果目标是博士申请，可强化「研究问题」与「论文」；如果目标是 AI / 产业岗位，可强化「项目」与「实践」。

**风格方向**

- 当前是「暖纸色科研档案」；可切到更冷静的「夜间天文台」深色版、或更克制的学术简历式排版；
- 可以增加一个「研究摘要」折叠层，或把插画换成真实的量子相变数值图；
- 可以增加中英双语切换，方便海外申请或国际交流。
