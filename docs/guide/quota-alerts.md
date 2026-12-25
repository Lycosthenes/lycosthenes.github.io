# 三维度预算护栏与系统告警中心

多模态视觉大模型按图像与上下文计费，如果不设防，在一次性历史同步或上游中转异常重试时很容易造成账单失控。Lycosthenes 内置了完整的 **AI 用量账本 + 三维度护栏 + 错误分类熔断器 + 站外告警中心**。

## 1. 三维度日 / 月预算护栏

在后台 **概览与配置 → AI 引擎 / 预算 / 告警 / B站数据源** 中，可以独立设定以下任意组合（填 `0` 表示不限制该维度）：

| 维度 | 可配项 | `External` 引擎是否受限 |
| :--- | :--- | :---: |
| **分析场次** | 每日最大场次、每月最大场次、自动触发每日上限 | 受限 |
| **Token 消耗** | 每日 Token 上限、每月 Token 上限 | 启用辅助视觉模型后受限 |
| **估算费用** | 货币符号（`$` / `¥` / `€`）、每 1M Input/Output 单价、每日预算、每月预算 | 启用辅助视觉模型后受限 |

仅使用外部引擎时，系统不计算 Token 费用。配置[辅助视觉模型](/guide/ai-engine)后，系统会按填写的输入和输出单价估算费用。Token 或费用达到上限时，系统跳过辅助模型，外部主引擎可以继续运行。场次上限仍适用于整场任务。

### 软预警与硬拦截行为
1. **软预警（默认 `80%`）**：当任意维度用量达到预警线时，向告警中心写入一条 `warning` 告警并推送到已启用的站外渠道；**同一周期（当天 / 当月）同维度严格去重，不会反复轰炸**。
2. **硬拦截（`100%`）** 适用于场次超限，以及以视觉大模型为主引擎时的 Token 或费用超限。
   - 后台自动排队任务立即停止触发，防止预算击穿；
   - 管理员在工作台手动点击 AI 分析时，后端会返回 `HTTP 429`（`code: "quota_exceeded"`），前端弹窗提示超额原因；如果管理员确认要临时破例分析该场次，可点击确认携带 `ignore_budget: true` 强制执行。

## 2. 上游故障精准分类与自动熔断

Lycosthenes 会在每次调用失败后解析 HTTP 状态码与上游错误正文，分为 4 类处理：

| 错误类型 | 典型上游特征 | 熔断策略 |
| :--- | :--- | :--- |
| **`quota_exhausted`**（欠费 / 额度耗尽） | HTTP `402`；OpenAI/中转站返回 HTTP `429` 且正文含 `insufficient_quota` / `billing_hard_limit` / 余额不足；Anthropic `credit balance is too low` | **立即触发熔断**，发 `critical` 告警 |
| **`auth_error`**（鉴权失效） | HTTP `401` / `403`、API Key 无效或被吊销 | **立即触发熔断**，发 `critical` 告警 |
| **`rate_limit`**（瞬时限流） | 普通 HTTP `429`（RPM / TPM 速率限制） | 累计连续失败次数，达到阈值（默认 `3` 次）后熔断 |
| **`provider_down`**（上游不可用） | HTTP `5xx`、连接超时、外部服务未启动（connection refused） | 累计连续失败次数，达到阈值后熔断 |

### 解除熔断
排查并解决原因（如给 API 充值、更换 Key 或重新启动本地 External 引擎）后：
1. 在管理后台顶部红色熔断横幅点击「前往处理」；
2. 点击 **「一键解除熔断」**，系统自动清零连续失败计数并恢复自动队列调度。

## 3. 系统告警中心触发场景

除 AI 额度与熔断外，告警中心还统一汇聚运维级异常：
- `ai_quota`：日/月额度预警、额度耗尽、触发熔断；
- `ai_provider`：API 鉴权失败、模型不可用、External 服务连续失联；
- `bili_risk`：B 站同步或对账过程中触发 `-352 / 412` 风控退避。

未读告警会实时反映在管理后台顶部横幅与 **任务中心 → 告警** 徽标上，支持单条标为已读或「全部标为已读」。

## 4. 站外推送渠道逐项配置指南

告警中心内置零外部依赖纯 HTTP 推送，支持同时配置多个渠道，并按最低严重级别（`info` / `warning` / `critical`）分流。配置完成后务必点击 **「发送测试推送」** 验证到达性。

| 渠道类型 | URL 填什么 | 附加字段 |
| :--- | :--- | :--- |
| **Bark (iOS / macOS)** | `https://api.day.app/<你的DeviceKey>`（或自建 Bark 域名） | 无需填写 |
| **飞书机器人** | 群机器人自定义 Webhook URL（`https://open.feishu.cn/open-apis/bot/v2/hook/...`） | 无需填写 |
| **钉钉机器人** | 群机器人 Webhook URL（`https://oapi.dingtalk.com/robot/send?access_token=...`） | 无需填写（如开启关键词校验，建议在钉钉机器人添加 `Lycosthenes` 或 `告警` 关键词） |
| **企业微信机器人** | 群机器人 Webhook URL（`https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=...`） | 无需填写 |
| **Discord** | 频道 Webhook URL（`https://discord.com/api/webhooks/...`） | 无需填写（海外网络需配置代理） |
| **Telegram Bot** | 留空使用 `https://api.telegram.org`（或填反代地址） | **Secret** 填 Bot Token；**Chat ID** 填接收群组/个人数字 ID |
| **通用 Webhook** | 任意接收 `POST application/json` 的接口地址 | **Secret** 可选，填后自动附带 `Authorization: Bearer <secret>` |

::: tip 通用 Webhook 请求体格式
```json
{
  "category": "ai_quota",
  "severity": "critical",
  "title": "AI 自动识别已触发熔断保护",
  "message": "上游 API 额度/余额不足: insufficient_quota ...",
  "timestamp": "2026-12-25T10:00:00Z"
}
```
:::
