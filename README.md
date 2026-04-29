# AI 记账助手小程序

这是基于当前 PRD、界面交互文档和 Figma 原型开发的微信小程序 MVP。

## 关联材料

- PRD：[prd_ai_bookkeeping_assistant.md](./prd_ai_bookkeeping_assistant.md)
- 需求池：[ai_bookkeeping_requirements_pool.md](./ai_bookkeeping_requirements_pool.md)
- 界面与交互设计：[interface_interaction_design.md](./interface_interaction_design.md)
- 本地网页原型：[prototype/index.html](./prototype/index.html)
- Figma 原型：[AI 记账助手小程序原型](https://www.figma.com/design/tpFo2lkQ0pljN9KHDGv2G7)

## 当前实现

- 首页聊天记账。
- 文字输入生成未确认账单，优先请求后端 AI 解析接口，未配置或失败时回退到本地规则解析。
- 语音按钮支持录音，优先上传后端 ASR 接口，未配置或失败时回退到本地演示转写。
- 左侧 2/3 宽菜单：账单确认、我的账本、最近 8 笔账单。
- 最近账单在菜单内按未确认 / 已确认分组。
- 账单确认页：双列瀑布式卡片、字段编辑、确认入账。
- 我的账本页：已确认账单按日期分组倒序展示，支持定位高亮。
- 账单详情页：已确认账单可编辑和删除。
- 统计看板：本月收入、支出、结余、分类排行、最近 7 天趋势。
- 数据备份：支持 JSON / CSV 复制导出，支持 JSON 恢复覆盖本地账本。
- 本地存储：使用 `wx` storage 保存账单。

## 后端接口

默认 `utils/service-config.js` 的 `baseUrl` 指向当前本机局域网后端 `http://192.168.1.103:8787`。小程序会优先请求后端 `/parse` 和 `/transcribe`，未配置或失败时回退到本地解析和演示转写。

如果本机 IP 变化，可在代码中更新 `baseUrl`，或通过 `wx.setStorageSync("ai_bookkeeping_service_config", { baseUrl: "https://your-api.example.com" })` 写入配置。

### AI 解析接口

`POST /parse`

请求：

```json
{
  "text": "今天中午麦当劳花了 36，用微信",
  "now": "2026-04-24T01:00:00.000Z"
}
```

响应支持以下任一格式：

```json
{
  "bill": {
    "amount": 36,
    "time": "2026-04-24T04:30:00.000Z",
    "type": "支出",
    "category": "餐饮",
    "merchant": "麦当劳",
    "payment_method": "微信",
    "note": "午餐"
  }
}
```

或：

```json
{
  "bills": []
}
```

### 语音识别接口

`POST /transcribe`

小程序用 `wx.uploadFile` 上传字段名为 `audio` 的音频文件。响应：

```json
{
  "text": "今天晚上打车花了 42，用支付宝"
}
```

本项目已内置一个 Node 后端适配器，支持调用阿里百炼 `Qwen3-ASR-Flash`：

```bash
export DASHSCOPE_API_KEY="sk-..."
export ASR_PROVIDER="qwen3-asr-flash"
npm run asr-server
```

可以先用阿里官方示例音频做一次真实连通测试：

```bash
export DASHSCOPE_API_KEY="sk-..."
npm run asr-live
```

也可以传入本地音频文件：

```bash
npm run asr-live -- ./fixtures/voice.mp3
```

默认服务地址：

```text
http://192.168.1.103:8787
```

小程序端把 `baseUrl` 配置成后端地址即可：

```js
wx.setStorageSync("ai_bookkeeping_service_config", {
  baseUrl: "http://192.168.1.103:8787"
});
```

后端可选环境变量：

- `DASHSCOPE_API_KEY`：阿里百炼 API Key，必填。
- `DASHSCOPE_BASE_URL`：默认 `https://dashscope.aliyuncs.com/compatible-mode/v1`。
- `QWEN_ASR_MODEL`：默认 `qwen3-asr-flash`。
- `QWEN_ASR_FORMAT`：默认 `mp3`。
- `QWEN_ASR_LANGUAGE`：可选，指定语言。
- `QWEN_ASR_CONTEXT`：可选，给模型的领域提示词。

## iPhone 15 界面适配

页面使用自定义导航栏，并通过 `wx.getWindowInfo()` 与 `wx.getMenuButtonBoundingClientRect()` 计算真实状态栏、微信胶囊按钮和导航栏高度。

适配要点：

- 无 `wx.getSystemInfo()` 依赖，避免基础库 3.7.0 后的提示。
- 顶部导航保留左端菜单键与居中产品名，不占用微信右上角胶囊区域。
- 首页聊天区、账单确认页、我的账本页的滚动高度根据导航栏高度动态计算。
- 底部输入区和底部提示区使用 `env(safe-area-inset-bottom)` 适配 iPhone 15 底部安全区。
- 无底部导航，保持与当前 Figma 原型一致。
- 首页输入区采用文字输入框、语音图标按钮、文字“发送”按钮，布局与当前 Figma 原型保持一致。
- 左侧菜单栏宽度为页面宽度的 2/3，最近账单合并在菜单内，兼顾信息密度与上下文保留。

## 开发说明

用微信开发者工具打开当前目录即可预览小程序。

当前 ASR 和 AI 解析是本地适配层：

- `utils/asr-client.js` 在没有后端时回退到演示转写。
- `utils/ai-client.js` 在没有后端或后端失败时回退到 `utils/parser.js`。
- 后续接入真实服务时，优先替换解析适配层，保持页面数据结构不变。

## 微信开发者工具日志说明

当前 `project.config.json` 使用的是 `touristappid`，因此开发者工具会进入游客模式。控制台中可能出现以下工具内部提示：

- `SharedArrayBuffer will require cross-origin isolation`
- `getSystemInfo API 提示`
- `游客模式下，调用 wx.operateWXData 是受限的`
- `webapi_getwxaasyncsecinfo:fail`

这些日志不是当前业务代码抛出的错误。本项目目前只使用了 `wx.getStorageSync`、`wx.setStorageSync`、`wx.showToast` 和页面导航 API。

如果需要消除游客模式相关提示，请在微信开发者工具中使用真实小程序 AppID 导入项目，或把 `project.config.json` 中的 `appid` 替换为你的测试号 / 正式小程序 AppID。

## 测试

```bash
npm test
npm run check
```
