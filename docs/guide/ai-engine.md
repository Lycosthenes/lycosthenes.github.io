# AI 识别引擎与 External 外部协议

Lycosthenes 抽象了统一的 `TaggerProvider` 引擎接口，在后台 **「AI / 告警 / 源配置」** 中可随时热切换：

| Provider | 适用场景 |
| :--- | :--- |
| `disabled` | 仅启用人工雪碧图工作台与众包协作，零 API 消耗 |
| `openai` | OpenAI 兼容 `/v1/chat/completions` 多模态视觉接口（GPT-4o-mini / GPT-4o / Gemini / Qwen-VL / OneAPI / Ollama） |
| `anthropic` | Anthropic Claude 多模态视觉接口（支持自定义 Base URL） |
| `external` | 接入自定义外部识别服务（免拼 Contact Sheet，免传 Prompt） |

## External 外部识别引擎协议

选择 `external` 模式后，Lycosthenes 跳过多模态拼图与 Prompt 拼接，直接与目标服务通过两个 HTTP 端点通信（若配置了 API Key，请求头自动携带 `Authorization: Bearer <token>`）：

### 1. 健康检查 `GET /health`

返回 HTTP 200 JSON 即可通过后台连通性测试：

```json
{
  "ok": true,
  "engine": "my-vision-engine",
  "version": "1.0.0"
}
```

### 2. 场次分析 `POST /analyze`

主服务提交结构化场次、分 P 与雪碧图元数据，外部引擎返回标准游戏分段 JSON：

```json
{
  "model": "my-vision-engine",
  "segments": [
    {
      "game_id": 42,
      "game_name": "Hollow Knight",
      "sub_tag": "",
      "start_time": 120,
      "end_time": 3480,
      "confidence": 92,
      "reason": "matched gameplay frames"
    }
  ]
}
```

> 若 Lycosthenes 运行在 Docker 容器内而外部引擎运行在宿主机，Base URL 可直接填写 `http://host.docker.internal:<port>`。
