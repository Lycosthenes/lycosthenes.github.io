# Docker 快速部署

Lycosthenes 默认采用 **单容器 + SQLite WAL 零依赖架构**，前端静态资源与 Go 后端二进制合包运行，所有持久化数据统一收口在容器 `/data` 卷中，开箱即用。

## 环境要求

- Docker 20.10+ 与 Docker Compose v2（`docker compose`）
- 架构支持：`linux/amd64` 与 `linux/arm64`（兼容普通 x86 云主机、ARM VPS、Apple Silicon 与各类 NAS）
- 内存建议：容器已默认设置 `GOMEMLIMIT=384MiB`，**512MB~1GB 内存的轻量服务器**即可稳定运行

## 1. 拉取部署配置并启动

### 方式一：直接拉取官方预构建镜像（推荐）

```bash
git clone https://github.com/Lycosthenes/lycosthenes.git
cd lycosthenes
cp .env.example .env
docker compose up -d
```

`docker-compose.yml` 默认指向 `ghcr.io/lycosthenes/lycosthenes:latest`，会直接拉取多架构预构建镜像。

### 方式二：在本地从源码自行编译镜像

如果你修改了前后端源码，可执行：

```bash
docker compose up -d --build
```

## 2. 默认端口映射说明

| 宿主机端口 | 容器内端口 | 用途与安全边界 |
| :--- | :---: | :--- |
| `${PUBLIC_PORT:-31629}` | `213` | **公网观众访问端**：路由表物理屏蔽 `/admin`、`/api/v1/admin/*` 与 `DELETE` 接口 |
| `127.0.0.1:${ADMIN_HOST_PORT:-31630}` | `214` | **站长管理后台**：默认仅绑定宿主机回环 `127.0.0.1`，严禁直接暴露公网 |

::: warning Rootless Docker / Podman 用户的端口提示
若容器无法绑定低于 1024 的端口，请在 `docker-compose.yml` 的 `services.app` 中同步调整监听端口、端口映射和健康检查。保留已有的其他环境变量。
```yaml
environment:
  PORT: "8080"
  ADMIN_PORT: "8081"
ports:
  - "${PUBLIC_PORT:-31629}:8080"
  - "127.0.0.1:${ADMIN_HOST_PORT:-31630}:8081"
healthcheck:
  test: ["CMD", "wget", "-qO-", "http://127.0.0.1:8080/api/v1/health"]
```
镜像内置的健康检查访问 213 端口，若只改监听和映射端口，容器会被误判为不健康。
:::

## 3. 首次初始化 5 步走

### 第 1 步：获取管理员密钥（`ADMIN_TOKEN`）

如果你在 `.env` 中没有手动填写 `ADMIN_TOKEN`，首次启动时后端会自动生成一串高强度随机密钥并持久化到数据库 `app_settings` 表。执行以下命令查看：

```bash
docker compose logs app | grep -i -E "ADMIN_TOKEN|管理员密钥"
```

### 第 2 步：进入站长管理后台

- **本机部署**：直接在浏览器打开 `http://127.0.0.1:31630/admin`
- **远程云服务器部署**：在本机终端建立 SSH 端口转发，再打开 `http://127.0.0.1:31630/admin`：
  ```bash
  ssh -N -L 31630:127.0.0.1:31630 user@your-server-ip
  ```

粘贴 `ADMIN_TOKEN` 完成解锁。

### 第 3 步：热配置目标主播与录播源

进入后台 **概览与配置 → AI 引擎 / 预算 / 告警 / B站数据源**：

1. 填写 **目标主播 UID（`TARGET_UP_MID`）**、**主播名称** 及 **官方直播回放系列 ID（`OFFICIAL_SERIES_ID`）**；
2. 如有第三方录播组，点击「添加第三方录播源」填入其 UID 与标题过滤规则；
3. 点击「保存数据源配置」即刻热生效，**无需重启容器**。

不知道怎么找 `MID` 和 `Series ID`？请看 [数据源配置与同步机制](/guide/sources-and-sync)。

### 第 4 步：触发首次同步

切到 **概览与配置 → 运行与同步策略**，点击「立即触发同步」，观察 **任务中心 → 同步与对账流水** 中的拉取进度。同步完成后，刷新公网前台 `http://localhost:31629` 即可看到已归并好的直播场次列表。

### 第 5 步（可选）：配置 AI 自动识别与站外告警

回到 **概览与配置 → AI 引擎 / 预算 / 告警 / B站数据源**：
- 选择 `OpenAI 兼容多模态`、`Anthropic Claude` 或 `External 外部识别引擎`；
- 设定每日/每月场次、Token 与费用预算上限；
- 点「测试连通性」通过后保存；
- 按需添加 Bark / 飞书 / 钉钉 / 企业微信 / Discord / Telegram 推送渠道并发送测试消息。

## 4. 三层配置分工一览

| 配置层 | 放哪些配置 | 生效方式 |
| :--- | :--- | :--- |
| **`Dockerfile`** | 容器固定路径（`DATA_DIR=/data`、`STATIC_DIST_DIR=/app/dist`）、时区 `Asia/Shanghai`、内存上限 `GOMEMLIMIT` | 构建时固化 |
| **`.env` / `docker-compose.yml`** | 端口映射、`DATABASE_URL`、`PUBLIC_BASE_URL`、代理 `HTTP_PROXY`/`HTTPS_PROXY`、初始 `ADMIN_TOKEN`/`IP_HASH_SALT` | 重建容器生效 |
| **管理后台 Web UI** | 主播与第三方录播源、B站 Cookie、同步策略、站点标题/公告/只读开关、AI 模型与三维度预算、告警推送渠道 | **实时热生效** |

## 5. 切换为 PostgreSQL（可选）

高并发写库或偏好 PostgreSQL 时：

1. 在 `.env` 中取消 `DATABASE_URL` 注释并确认凭据与 `POSTGRES_*` 一致：
   ```dotenv
   DATABASE_URL=postgres://lycosthenes:lycosthenes_secret@postgres:5432/lycosthenes?sslmode=disable
   ```
2. 使用 `postgres` profile 启动：
   ```bash
   docker compose --profile postgres up -d
   ```

::: info 即使使用 PostgreSQL，仍需保留 `/data` 挂载卷
雪碧图缓存（`/data/cache`）、游戏封面（`/data/covers`）与待认领缩略图（`/data/unconfirmed_thumbs`）仍保存在 `/data` 磁盘目录中。
:::

## 6. 本地源码开发启动（非 Docker）

准备 Go 1.27.5、Node.js 22.12 及以上的 22.x 版本和 pnpm 10。两个终端都从主站仓库根目录执行。

```bash
# 终端 1 先构建后台页面，再启动 Go 服务
(cd frontend && pnpm install --frozen-lockfile && pnpm build)
(cd backend && ADMIN_PORT=8081 STATIC_DIST_DIR=../frontend/dist go run ./cmd/server)

# 终端 2 启动支持热更新的观众端
(cd frontend && pnpm dev --port 5174 --strictPort)
```

- **观众端**打开 `http://localhost:5174`。Vite 默认使用 5173，示例指定油猴脚本已匹配的 5174。`/api` 请求会转发到 `http://localhost:8080`。
- **管理后台**打开 `http://127.0.0.1:8081/admin`。首次启动时可从终端 1 查看自动生成的管理员密钥。后台页面来自 `frontend/dist`，修改前端后需重新执行 `(cd frontend && pnpm build)` 并刷新页面。

源码启动时，`ADMIN_PORT` 默认为空，管理接口和观众接口共用 8080 端口。示例显式设置了独立管理端口和静态资源目录。若省略 `STATIC_DIST_DIR`，Go 不提供前端页面。
