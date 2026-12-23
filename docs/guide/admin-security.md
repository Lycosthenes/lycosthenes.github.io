# 双端口物理隔离与公网反代安全

Lycosthenes 采用 **双 Gin 实例物理隔离** 设计，而不是仅依赖前端隐藏按钮：

- **公网端口（Docker 内 `:213`，默认宿主机 `:31629`）**：
  - 启动时以 `adminEnabled = false` 构造路由树；
  - 物理上**不注册**任何 `/admin` 页面路由、`/api/v1/admin/*` 接口或 `DELETE` 接口，即使请求伪造 `X-Admin-Token` 也直接返回 `404`。
- **管理端口（Docker 内 `:214`，默认宿主机 `127.0.0.1:31630`）**：
  - 仅绑定宿主机回环地址 `127.0.0.1`，外网无法直接触达；
  - 建议仅通过 SSH 端口转发（`ssh -L 31630:127.0.0.1:31630 user@server`）或内网 WireGuard / Tailscale 访问管理后台。

## 反向代理推荐配置（Nginx 示例）

只反代公网端口 `31629`，不要将 `31630` 暴露在公网域名下：

```nginx
server {
    listen 443 ssl http2;
    server_name clip.example.com;

    location / {
        proxy_pass http://127.0.0.1:31629;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```
