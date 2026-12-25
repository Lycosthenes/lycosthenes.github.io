# 数据源配置与同步机制

Lycosthenes 的核心能力之一是将**主播官方直播回放**与**多个第三方录播号**自动归并到同一场直播（`StreamSession`），并根据录制时间戳自动对齐不同片源之间的时间偏移。

## 1. 如何查找目标主播的 `MID` 与 `OFFICIAL_SERIES_ID`

### 查找主播 UID（`TARGET_UP_MID`）
打开目标主播的 B 站个人空间页，地址栏中数字即为 `MID`：
```text
https://space.bilibili.com/12345678  ->  TARGET_UP_MID = 12345678
```

### 查找官方直播回放系列 ID（`OFFICIAL_SERIES_ID`）
1. 进入该主播的 B 站个人空间 → 点击 **合集和列表**（或 **投稿 → 直播回放** 系列）；
2. 点进「直播回放」系列列表页，查看浏览器地址栏中的 `sid=` 参数：
   ```text
   https://space.bilibili.com/12345678/lists/987654?type=series
   或
   https://space.bilibili.com/12345678/channel/seriesdetail?sid=987654
                                                              ^^^^^^
                                                OFFICIAL_SERIES_ID = 987654
   ```

::: tip 如果主播没有官方回放系列，只有第三方录播号怎么办？
完全支持！将 `OFFICIAL_SERIES_ID` 留空或填 `0`，仅配置一个或多个第三方录播源即可正常工作。
:::

## 2. 配置多个第三方录播备份源

在管理后台 **概览与配置 → AI 引擎 / 预算 / 告警 / B站数据源** 中，可以自由添加任意数量的第三方录播源。每个录播源包含以下核心参数：

| 字段 | 说明与填写建议 |
| :--- | :--- |
| **录播号 UID (`mid`)** | 第三方录播 UP 主的 B 站 UID |
| **名称 (`name`)** | 用于前台片源胶囊展示（如 `某录播组`） |
| **标题必须包含词 (`title_include`)** | **综合录播号必填**（例如填主播名字），防止把该 UP 主录制的其他主播视频误收进来；**专属录播号可留空** |
| **标题排除词 (`title_exclude`)** | 用逗号分隔，推荐保留默认的 `合集,切片`，避免把精华剪辑或年度合集混入完整回放场次 |
| **默认流形态 (`variant_mode`)** | `default_danmaku`（默认弹幕/SC内压版，标题含「纯净/无弹幕」时自动判为纯净流）或 `default_clean`（默认纯净流，标题/分P含「弹幕」时自动判为弹幕版） |
| **已归档 (`archived`)** | 勾选后表示该录播号已停更，日常增量同步（`latest` / `daily-sync`）会自动跳过它，避免浪费 B 站请求配额 |

::: details 如需在首次启动前通过环境变量预设多源（`BACKUP_SOURCES_JSON`）
```dotenv
BACKUP_SOURCES_JSON=[{"id":"backup_a","mid":87654321,"name":"录播组A","short_name":"录播A","list_type":1,"title_include":"主播名","title_exclude":["合集","切片"],"variant_mode":"default_danmaku","parser_profile":"recorder_ymd_hms","priority":10,"archived":false,"min_duration_sec":60}]
```
一旦在后台 Web UI 点击过「保存数据源配置」，数据库持久化配置（`app_settings.sources_config_json`）将优先于 `.env` 生效。
:::

## 3. 同步模式与 L1 / L2 / L3 维护策略

Lycosthenes 优先使用 B 站**免 WBI 签名**的 `medialist` 接口拉取投稿列表，大幅降低触发风控的概率：

- **L1 增量追新（后台定时循环 / `latest`）**：
  - 默认周期自动检查最新录播、比对分 P 变化，对刚播完仍在补传分 P 的视频标记为 `updating`（连载追更中）；
  - 当视频超过静默窗口未再新增分 P 后，自动封口转为 `settled`，并触发队列中的 AI 自动识别（若已开启）。
- **L2 近 30 天对账自愈（`reconcile`）**：
  - 复查近 N 天场次的官方与第三方分 P 列表，自动补齐漏拉的新分 P、发现断播续场并重算时间偏移；
  - 若同步期间触发 B 站 `-352 / 412` 风控，对账任务会立即优雅中止并向告警中心推送 `bili_risk` 警告，防止雪崩封 IP。
- **L3 全量历史回溯（`history-sync`）**：
  - 首次建站时如需拉取过去数年的几百场老录播，建议通过容器内自带的 `history-sync` CLI 断点续拉。

## 4. 容器内 CLI 工具用法（历史回溯 & 定时对账）

镜像 `/app/` 目录下除主服务 `server` 外，还内置了两个独立的运维二进制：

### 一次性回溯历史老录播（`history-sync`）

```bash
# 拉取 2024-01-01 以来的全部官方与第三方历史回放（支持断点游标续传）
docker compose exec app /app/history-sync -min-date=2024-01-01 -delay-ms=200

# 仅回溯官方回放系列
docker compose exec app /app/history-sync -source=official -min-date=2023-01-01

# 仅回溯某一个指定的第三方录播源（按 MID 指定）
docker compose exec app /app/history-sync -source=87654321 -min-date=2024-01-01
```

常用参数一览：
- `-min-date=YYYY-MM-DD`：最早回溯日期（默认 `2021-01-01`）
- `-source=all|official|backup|<mid>`：限定回溯范围
- `-official-from-top=true`：从官方系列顶部扫描，补齐中间空洞
- `-backup-from-top=false`：默认从上次保存的翻页游标继续往历史翻，设为 `true` 则从头重扫
- `-delay-ms=120`：翻页请求间隔（毫秒），历史量很大时建议适当调大到 `250~500` 防风控

### 手动执行一次增量 + 30 天对账 + 雪碧图预热（`daily-sync`）

```bash
# 常规每日增量 + 近 30 天分P对账 + 新场次雪碧图元数据预热
docker compose exec app /app/daily-sync -count=6 -reconcile-days=30 -cache-shots=true

# 全量活跃源深度对账（适合久未维护后执行一次）
docker compose exec app /app/daily-sync -full-reconcile=true
```

## 5. `PURE_DATA_MODE`（纯数据中心模式）是什么？

在 `.env` 或启动参数中设置 `PURE_DATA_MODE=true` 后：
- 在线 Web 服务**完全禁止主动请求 B 站接口**（0 主动外连，绝不因访客访问触发服务器 IP 风控）；
- 同步与对账改由站长按需手动运行 `/app/daily-sync` 或由观众/站长在浏览器侧通过油猴脚本按需补拉并缓存；
- 非常适合部署在海外 VPS 或对 IP 风控极度敏感的场景。
