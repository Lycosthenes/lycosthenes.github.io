# Docker 快速部署

Lycosthenes 默认采用单容器 + SQLite WAL 零依赖架构，所有持久化文件统一落盘在容器内 `/data` 目录，开箱即用。

## 1. 拉取配置并启动

```bash
git clone https://github.com/Lycosthenes/lycosthenes.git
cd lycosthenes
cp .env.example .env
docker compose up -d
```

## 2. 端口说明

| 端口映射 | 容器端口 | 用途 |
| :--- | :---: | :--- |
| `${PUBLIC_PORT:-31629}:213` | `213` | 公网观众访问端口（物理隔离，无 `/admin` 与 `DELETE` 接口） |
| `127.0.0.1:${ADMIN_HOST_PORT:-31630}:214` | `214` | 站长管理后台（默认仅绑定宿主机回环地址，严禁直接暴露公网） |

## 3. 首次进入后台配置

1. 若 `.env` 中未预设 `ADMIN_TOKEN`，首次启动会自动生成随机密钥并写入数据库，通过以下指令查看：
   ```bash
   docker compose logs app | grep -i ADMIN_TOKEN
   ```
2. 浏览器访问 `http://127.0.0.1:31630/admin` 解锁后台。
3. 进入 **「AI / 告警 / 源配置」** 页面：
   - 填写目标主播 UID（`TARGET_UP_MID`）、官方直播回放系列 ID 及可选的第三方录播源；
   - 按需配置 AI 识别引擎、三维度预算上限与告警通知渠道；
   - 所有配置均支持热生效，无需重启容器。

## 4. 使用 PostgreSQL（可选）

如果希望使用 PostgreSQL 替代 SQLite：

1. 在 `.env` 中取消 `DATABASE_URL` 注释并设置数据库连接串；
2. 执行 `docker compose --profile postgres up -d`。
