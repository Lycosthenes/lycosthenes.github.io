# 数据持久化、备份与升级

## 1. 容器 `/data` 持久化目录结构

无论你使用默认的 SQLite 还是外接 PostgreSQL，Lycosthenes 都会把全部有状态数据统一存放在 `DATA_DIR`（Docker 默认 `/data`）下，挂载这一个卷即可完成整站持久化：

```text
/data/
├── biliup_clip.db          # SQLite WAL 主数据库（含场次、视频、分P、游戏、切片、投票、配置、告警）
├── biliup_clip.db-wal      # SQLite WAL 预写日志（备份物理文件时务必与主库一起或先 checkpoint）
├── biliup_clip.db-shm      # SQLite 共享内存索引
├── cache/                  # 雪碧图（Videoshot）磁盘缓存与静态代理图片缓存
├── covers/                 # 站长上传或本地化的游戏封面图（/covers/game_<id>.<ext>）
└── unconfirmed_thumbs/     # 「帮认游戏」待认领未知片段的高清截帧缩略图
```

## 2. 两种推荐备份方式

### 方式一：后台一键导出 JSON 全库快照（推荐日常使用）

登录管理后台 `http://127.0.0.1:31630/admin`，点击右上角 **「导出 JSON 快照」**。

特点：
- 热备份，无需停机，不锁库；
- 包含全部游戏、场次、视频、切片、投票与配置元数据；
- **安全脱敏**：导出内容自动剔除管理员密钥、API Key、B 站 Cookie 与推送渠道密钥，可安心存入网盘或作为公开数据集分享。

### 方式二：整卷冷备 / SQLite 安全物理备份（推荐升级大版本前执行）

如果要把整站（含封面图、本地缩略图和全部数据库表）原样迁移到新服务器：

```bash
# 1. 停止容器，确保 SQLite WAL 完全刷盘回写到 biliup_clip.db
docker compose stop app

# 2. 打包整个 Docker Volume 为 tar.gz（假设卷名为 lycosthenes_lycosthenes_data，可用 docker volume ls 确认）
docker run --rm \
  -v lycosthenes_lycosthenes_data:/data:ro \
  -v "$(pwd)":/backup \
  alpine tar czf /backup/lycosthenes-data-$(date +%F).tar.gz -C /data .

# 3. 重新启动容器
docker compose start app
```

::: danger 切勿在运行中只拷贝单个 `biliup_clip.db`
SQLite 运行在 WAL 模式下，最新写入可能还在 `biliup_clip.db-wal` 中。若不停服直接只拷 `.db` 主文件而漏掉 `-wal` / `-shm`，可能导致恢复后丢失最近一段时间的切片和配置，甚至损坏数据库。
:::

## 3. 平滑升级 Docker 镜像

Lycosthenes 每次启动时都会自动执行安全的数据库 Schema 迁移（GORM `AutoMigrate` + 增量字段补齐），日常升级只需两行命令：

```bash
docker compose pull
docker compose up -d
```

如果是自己从源码构建：

```bash
git pull
docker compose up -d --build
```

升级后可通过以下命令确认健康状态与版本日志：

```bash
docker compose logs --tail=50 app
curl -fsS http://127.0.0.1:31629/api/v1/health
```

## 4. 整站迁移到新服务器

1. 在旧服务器按上文「方式二」导出 `lycosthenes-data-YYYY-MM-DD.tar.gz` 并拷贝 `.env`；
2. 在新服务器拉取仓库、放入 `.env`，先创建并恢复卷内容：
   ```bash
   docker compose create
   docker run --rm \
     -v lycosthenes_lycosthenes_data:/data \
     -v "$(pwd)":/backup:ro \
     alpine tar xzf /backup/lycosthenes-data-YYYY-MM-DD.tar.gz -C /data
   ```
3. 执行 `docker compose up -d` 启动即可无缝衔接（包含原有 `ADMIN_TOKEN`、游戏封面与全部切片历史）。

## 5. SQLite vs PostgreSQL 怎么选？

| 对比维度 | SQLite WAL（默认） | PostgreSQL 16（`--profile postgres`） |
| :--- | :--- | :--- |
| 部署复杂度 | 极简，单容器零额外内存 | 多一个数据库容器（约多占 60~150MB 内存） |
| 适用规模 | 个人/粉丝站、日活数千、上千场次与数万条切片绰绰有余 | 多人高频并发写入、企业/大型社区或已有外部 PG 集群 |
| 备份恢复 | 直接打包 `/data` 卷 | 标准 `pg_dump` + 打包 `/data/{covers,cache,unconfirmed_thumbs}` |

大多数自建站长**直接使用默认 SQLite WAL** 即可获得最佳的运维性价比。
