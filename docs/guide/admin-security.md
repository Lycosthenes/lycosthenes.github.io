# 双端口物理隔离与公网反代安全

Lycosthenes 采用 **双 Gin 实例物理隔离** 设计，而非仅在前端隐藏管理按钮或依赖单层 Token 校验：

| 实例 | 容器内端口 | 默认宿主机映射 | 路由与权限边界 |
| :--- | :---: | :---: | :--- |
| **公网观众实例** | `:213` | `0.0.0.0:31629` | `adminEnabled = false`，**物理不注册** `/admin`、`/api/v1/admin/*` 与 `DELETE` 接口；即使伪造 `X-Admin-Token` 请求也只返回 `404` |
| **站长管理实例** | `:214` | `127.0.0.1:31630` | `adminEnabled = true`，开放完整管理治理 API 与后台 SPA 页面，且同时受 `X-Admin-Token` 常量时间比对校验 |

## 1. 安全地访问远程服务器的管理后台

由于管理端口仅绑定在服务器本机的 `127.0.0.1:31630`，外部公网完全无法直连。远程运维推荐以下两种方式（**严禁把 31630 直接反代到公网域名**）：

### 方式 A：SSH 本地端口转发（最通用）

在你的个人电脑终端执行：

```bash
ssh -N -L 31630:127.0.0.1:31630 user@your-server-ip
```

保持该终端开启，然后在本机浏览器访问：
```text
http://127.0.0.1:31630/admin
```

### 方式 B：Tailscale / WireGuard 内网组网

若服务器已接入你的私人 Tailscale / WireGuard 网络，可将 `docker-compose.yml` 中的管理端口改为绑定该内网网卡 IP（例如 `<tailscale-ip>:31630:214`），实现仅在个人私有内网中免 SSH 直连后台。

## 2. 公网反向代理配置示例（仅反代 `31629`）

### Nginx（推荐配合 Certbot 自动 HTTPS）

```nginx
server {
    listen 443 ssl http2;
    server_name clip.example.com;

    ssl_certificate     /etc/letsencrypt/live/clip.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/clip.example.com/privkey.pem;

    # 允许后台/工作台合理的请求体积（游戏封面上传上限等）
    client_max_body_size 10m;

    location / {
        proxy_pass http://127.0.0.1:31629;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
}
```

### Caddy（最简自动 HTTPS）

```txt
clip.example.com {
    reverse_proxy 127.0.0.1:31629
}
```

### Cloudflare Tunnel（无公网 IP / 家宽 / NAS 推荐）

在 `~/.cloudflared/config.yml` 中仅暴露公网 `31629` 端口：

```yaml
tunnel: <your-tunnel-id>
credentials-file: /path/to/<your-tunnel-id>.json

ingress:
  - hostname: clip.example.com
    service: http://127.0.0.1:31629
  - service: http_status:404
```

::: tip 配合反代务必填写 `PUBLIC_BASE_URL`
在 `.env` 中设置 `PUBLIC_BASE_URL=https://clip.example.com`，确保动态生成的分享链接、跨源头以及伴侣脚本识别地址与你的正式域名保持一致。
:::

## 3. 敏感凭据保护机制

- **只写脱敏（Write-Only Masked）**：AI 的 `API Key`、B 站的 `Cookie / SESSDATA`、以及告警推送的 `Secret / Bot Token` 存入数据库后，后端接口**永远只返回脱敏掩码**（例如 `sk-****abcd`）或布尔状态（`has_api_key: true`），前端页面与浏览器网络面板无法回读明文。
- **不留痕于镜像与导出**：`.dockerignore` 与 `.gitignore` 严格屏蔽 `.env` 与数据库文件；后台「导出 JSON 快照」功能会自动过滤全部敏感表项。
- **IP 隐私保护**：访客 IP 不以明文入库，全部经过服务端 `IP_HASH_SALT` 单向加盐哈希后仅用于限流与恶意小号集群识别。
