# AI 多引擎与 External 外部识别协议

Lycosthenes 抽象了统一的识别引擎接口，在后台 **概览与配置 → AI 引擎 / 预算 / 告警 / B站数据源** 中可实时切换并热生效，无需重启服务。

## 1. 四种 Provider 模式对比

| Provider | 适用场景 | 预算与限额 | 特点说明 |
| :--- | :--- | :--- | :--- |
| **`disabled`** | 纯人工雪碧图工作台 + 众包协作 | 无消耗 | 零外部 API 调用，适合完全依靠观众社区协作的站点 |
| **`openai`** | OpenAI 兼容多模态视觉接口（推荐开源默认） | 场次 + Token + 费用 | 支持 GPT-4o / Gemini / Qwen-VL / GLM-4V / OpenRouter / OneAPI / Ollama |
| **`anthropic`** | Anthropic Claude 原生视觉接口 | 场次 + Token + 费用 | 支持官方 API 或自定义兼容代理 Base URL |
| **`external`** | 自定义外部视觉/音频识别服务 | 场次上限与失联熔断，启用辅助模型后还检查 Token 和费用 | 主引擎收发结构化场次 JSON，可选用视觉模型辅助识别 |

## 2. 常见多模态模型配置参考

在后台点击顶部的「模型预设」胶囊可一键填入常用配置，也可按需自定义：

| 模型方案 | Provider | Base URL | 推荐 Model 名称 |
| :--- | :---: | :--- | :--- |
| **OpenAI GPT-4o-mini**（性价比高） | `openai` | `https://api.openai.com/v1` | `gpt-4o-mini` |
| **Google Gemini Flash**（OpenAI 兼容端点） | `openai` | `https://generativelanguage.googleapis.com/v1beta/openai` | `gemini-2.5-flash` |
| **阿里云百炼 Qwen-VL**（国内直连） | `openai` | `https://dashscope.aliyuncs.com/compatible-mode/v1` | `qwen-vl-plus` |
| **Anthropic Claude** | `anthropic` | 留空使用官方默认地址 | `claude-sonnet-5-5` |
| **Ollama 本地视觉模型** | `openai` | `http://host.docker.internal:11434/v1` | `qwen2.5vl:7b` 等多模态模型 |

::: tip 关于自定义 Prompt 补充
`openai` 与 `anthropic` 模式下可在后台填写 **自定义 Prompt 补充**——非常适合告诉模型主播的常见黑话、高频联机整合包名称或容易误认的小众独立游戏，显著提升识别准确率。
:::

::: info `json_object` 自动回退兼容
部分兼容层或本地 Ollama 模型不支持 `response_format: { type: "json_object" }` 并会返回 HTTP 400。Lycosthenes 已内置自动降级：检测到此类 400 响应会自动剥离 `response_format` 重试，并从文本响应中稳健提取 JSON。
:::

## 3. 多模态识别流水线原理（LLM 模式）

对每场直播进行分析时，后端会自动执行：
1. **收集全片源雪碧图**：聚合已对齐的各分 P 雪碧图时间点；
2. **拼装网格 Contact Sheet**：将采样帧按时间网格拼成带精确时间戳标注的 JPEG 拼图；
3. **全局粗扫识别**：提交给视觉模型产出游戏名称、大类（如杂谈/看片）与粗略起止点；
4. **边界精修（带成本预判）**：若剩余预算充足，自动对切段边界附近进行高密度局部二次采样精修；
5. **写入 AI 草稿区**：结果以「AI 识别草稿」形态入库，供站长/协作者在工作台审核后一键采纳，**不会未经确认直接覆盖高质量人工切片**。

---

## 4. `External` 外部识别引擎协议规范

如果你拥有自研的视觉指纹库、OCR 识别器、CLIP/Embedding 检索服务或本地推理脚本，选择 `external` 模式即可零改动接入 Lycosthenes。

### 可选的辅助视觉模型

在后台选择 `external` 后，可在「引擎 + LLM 级联协同」中单独配置 OpenAI 兼容或 Anthropic 视觉模型。辅助模型有独立的服务地址、密钥和模型名称。建议先测试连通性，再保存配置。

- 未启用辅助模型时，只使用外部引擎的结果。
- 启用后，系统会从至少 30 秒的未知片段或低置信度片段中抽取画面，交给辅助模型识别。低置信度指分数大于 0 且低于设定阈值，阈值默认为 65。若这一步失败，仍保留外部引擎的结果。
- 勾选低清自动切换后，若有尺寸信息的分 P 中至少一半的雪碧图单帧宽度不超过 200 像素，且预算允许，系统会直接使用辅助模型分析整场。这可能比只处理个别片段消耗更多 Token。

启用前请确认所选服务可以接收录像画面，并按辅助模型的实际计价设置[用量与预算](/guide/quota-alerts)。

### 鉴权约定
- 若后台填写了 **API Key / Bearer Token**，主服务在调用以下全部端点时都会附加请求头：
  ```http
  Authorization: Bearer <your-token>
  ```
- 若后台 API Key 留空，则不发送 `Authorization` 头。

### 端点 1：健康检查 `GET {base_url}/health`

用于后台点击「测试连通性」时的状态探测。返回 `HTTP 200` 及任意 JSON 即可视为健康：

```json
{
  "ok": true,
  "engine": "my-custom-vision-v1",
  "games": 320,
  "dim": 768
}
```

### 端点 2：场次识别 `POST {base_url}/analyze`

#### 请求体（`ExternalAnalyzeRequest`）

主服务会直接传递该场次对齐后的分 P 列表与完整雪碧图目录（`videoshot`），外部服务可直接按需拉取/解析原始雪碧图，不受 Contact Sheet 压缩损失影响：

```json
{
  "session_id": 128,
  "stream_date": "2026-12-20",
  "title": "2026-12-20 直播回放",
  "all_titles": [
    "【直播回放】2026年12月20日",
    "【录播】261220 纯净流"
  ],
  "bvid": "BV1xxxxxxxxx",
  "source_type": "official",
  "variant": "official",
  "duration": 18420,
  "offset_sec": 0,
  "parts": [
    {
      "bvid": "BV1xxxxxxxxx",
      "page": 1,
      "cid": 123456789,
      "duration": 3600,
      "start_offset": 0,
      "part_title": "P1",
      "videoshot": {
        "image": ["//i0.hdslb.com/bfs/videoshot/xxxx.jpg"],
        "index": [0, 12, 24, 36],
        "img_x_len": 10,
        "img_y_len": 10,
        "img_x_size": 160,
        "img_y_size": 90
      }
    }
  ]
}
```

#### 响应体（`ExternalAnalyzeResponse`）

返回 `HTTP 200` JSON，结构与 LLM 分段完全同构；若你的引擎已匹配到 Lycosthenes 游戏库内的 ID，可直接回传 `game_id` 跳过按名称模糊匹配：

```json
{
  "model": "my-custom-vision-v1",
  "summary": "识别出 2 个主要游戏时段",
  "frames_analyzed": 840,
  "segments": [
    {
      "start_time": 120,
      "end_time": 7380,
      "kind": "game",
      "game_id": 42,
      "game_name": "Hollow Knight",
      "platform": "PC",
      "sub_tag": "钢魂模式",
      "note": "",
      "confidence": 94,
      "evidence": "matched 186 frames, avg cosine=0.89"
    },
    {
      "start_time": 7380,
      "end_time": 9600,
      "kind": "category",
      "game_name": "杂谈 / 互动",
      "confidence": 88,
      "evidence": "desktop + chat overlay"
    }
  ]
}
```

关键字段说明：
- `start_time` / `end_time`：单位为**场次绝对秒数**（已包含 `offset_sec` 与 `parts[].start_offset`）；
- `kind`：`"game"`（具体游戏）或 `"category"`（非游戏环节，如杂谈、观影）；
- `game_id`：可选，若提供且存在于主站游戏库中则优先精确关联，否则按 `game_name` 自动匹配或建待认领草稿；
- `confidence`：`0 ~ 100` 的置信度整数，供工作台「仅采纳高置信（≥75）」筛选使用；
- `evidence`：可选，简短的匹配依据说明，会展示在工作台 AI 草稿审核卡片上。

::: details 40 行 Python FastAPI 极简 External 引擎骨架示例
```python
from fastapi import FastAPI, Header, HTTPException
from pydantic import BaseModel

app = FastAPI()
EXPECTED_TOKEN = "change-me"

def check_auth(authorization: str | None):
    if EXPECTED_TOKEN and authorization != f"Bearer {EXPECTED_TOKEN}":
        raise HTTPException(status_code=401, detail="unauthorized")

@app.get("/health")
def health(authorization: str | None = Header(default=None)):
    check_auth(authorization)
    return {"ok": True, "engine": "demo-python-tagger"}

@app.post("/analyze")
def analyze(payload: dict, authorization: str | None = Header(default=None)):
    check_auth(authorization)
    duration = int(payload.get("duration") or 3600)
    # 在此遍历 payload["parts"] 中的 videoshot.image / index 运行你的推理逻辑
    return {
        "model": "demo-python-tagger",
        "frames_analyzed": len(payload.get("parts") or []),
        "segments": [
            {
                "start_time": 0,
                "end_time": duration,
                "kind": "game",
                "game_name": "Example Game",
                "confidence": 85,
                "evidence": "demo stub"
            }
        ]
    }
```
启动：`uvicorn app:app --host 0.0.0.0 --port 9001`，在 Docker 化 Lycosthenes 后台将 Base URL 设为 `http://host.docker.internal:9001` 即可联通。
:::
