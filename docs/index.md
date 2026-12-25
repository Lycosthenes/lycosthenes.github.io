---
layout: home

hero:
  name: Lycosthenes
  text: 漫长直播回放的游戏时间轴导览
  tagline: 众包协作打标 + 多模态 AI 自动分段 + 双端口物理隔离，帮观众在数小时录像中一秒空降想看的游戏章节。
  actions:
    - theme: brand
      text: Docker 快速开始
      link: /guide/quick-start
    - theme: alt
      text: 操作手册
      link: /usage/viewer-and-userscript
    - theme: alt
      text: 安装伴随油猴脚本
      link: https://greasyfork.org/zh-CN/scripts/612554
    - theme: alt
      text: 常见问题 FAQ
      link: /faq

features:
  - title: 多源场次自动归并
    details: 自动同步主播官方回放与多个第三方录播号，智能区分纯净流与弹幕版，并依据分 P 挂钟自动对齐断播与时间偏移。
  - title: 雪碧图逐帧打标工作台
    details: 无需下载数 GB 原视频，基于分 P 雪碧图即可可视化定位游戏起止时间，支持 I/O 快捷键、AI 草稿采纳与评论区指路轴导出。
  - title: 统一多引擎 AI 识别
    details: 内置 OpenAI 兼容多模态（GPT-4o / Gemini / Qwen-VL / Ollama）、Anthropic Claude 与 External 外部识别协议，管理后台热切换。
  - title: 三维度额度护栏与告警中心
    details: 实时核算日/月场次、Token 与估算费用，支持软预警、欠费/鉴权失效秒级熔断，以及 7 种站外渠道推送。
  - title: 双端口物理隔离安全架构
    details: 公网端口物理不挂载任何 /admin 与 DELETE 路由；管理后台默认仅绑定本机回环，API Key 与 Cookie 严格脱敏。
  - title: 众包共识与反捣乱风控
    details: 匿名身份密钥、漫游账号升级、Lv.0~Lv.3 信任分级、冲突裁决、软删除回收站、同 IP 集群影封与一键 Nuke 回滚。
---

## 按角色快速进入

| 你的角色 | 推荐阅读路线 |
| :--- | :--- |
| **第一次部署的站长** | [Docker 快速部署](/guide/quick-start) → [数据源配置与同步](/guide/sources-and-sync) → [双端口安全反代](/guide/admin-security) |
| **日常维护数据的管理员** | [站长后台 6 大工作区](/usage/admin-operations) → [预算护栏与告警](/guide/quota-alerts) → [备份与升级](/guide/backup-and-upgrade) |
| **看录像 / 参与打标的观众** | [观众端与油猴伴侣脚本](/usage/viewer-and-userscript) → [雪碧图工作台操作](/usage/workbench-tagging) → [协作广场与信任分](/usage/identify-and-crowdsourcing) |
| **接入自研识别引擎的开发者** | [AI 多引擎与 External 协议](/guide/ai-engine) → [注意细节与避坑清单](/notes/pitfalls-and-details) |

## 30 秒体验部署流程

```bash
git clone https://github.com/Lycosthenes/lycosthenes.git
cd lycosthenes
cp .env.example .env
docker compose up -d
```

1. **查看初始管理员密钥**：`docker compose logs app | grep -i ADMIN_TOKEN`
2. **解锁本机后台**：浏览器打开 `http://127.0.0.1:31630/admin`（远程服务器建议通过 SSH 端口转发访问）
3. **热配置即生效**：在后台 **概览与配置 → AI 引擎 / 预算 / 告警 / B站数据源** 填入主播 UID 与可选 AI 模型，无需重启容器即可开始同步与索引。

::: tip 为什么叫 Lycosthenes？
命名源自 16 世纪目录与百科汇编先驱 **Conrad Lycosthenes (1518–1561)**——面对动辄 6~10 小时的直播录像长卷，Lycosthenes 像一位熟门熟路的引路向导，把散落的时间轴编目成清晰的游戏目录，让你轻点即达想看的每一段时光。
:::
