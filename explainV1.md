# 手势数字识别系统 —— 代码文件详解

本文档逐一解释项目中每个代码文件的功能，以及它们如何通过调用关系串联起来，实现端到端的手势数字识别。

---

## 目录

- [一、后端（Flask + SQLite）](#一后端flask--sqlite)
  - [1. config.py — 配置中心](#1-configpy--配置中心)
  - [2. database.py — 数据库连接与初始化](#2-databasepy--数据库连接与初始化)
  - [3. models.py — 数据模型](#3-modelspy--数据模型)
  - [4. routes/recognition.py — 识别结果提交接口](#4-routesrecognitionpy--识别结果提交接口)
  - [5. routes/history.py — 历史记录管理接口](#5-routeshistorypy--历史记录管理接口)
  - [6. routes/__init__.py — 路由模块导出](#6-routes__init__py--路由模块导出)
  - [7. app.py — Flask 应用入口](#7-apppy--flask-应用入口)
- [二、前端（浏览器端）](#二前端浏览器端)
  - [8. index.html — 页面骨架](#8-indexhtml--页面骨架)
  - [9. style.css — 样式](#9-stylecss--样式)
  - [10. ui.js — UI 更新模块](#10-uijs--ui-更新模块)
  - [11. api.js — 后端 API 调用封装](#11-apijs--后端-api-调用封装)
  - [12. camera.js — 摄像头控制](#12-camerajs--摄像头控制)
  - [13. gesture.js — 手势检测与识别（核心算法）](#13-gesturejs--手势检测与识别核心算法)
  - [14. app.js — 应用协调者](#14-appjs--应用协调者)
- [三、启动文件](#三启动文件)
  - [15. run.py — 一键启动](#15-runpy--一键启动)
- [四、完整调用链路（端到端）](#四完整调用链路端到端)

---

## 一、后端（Flask + SQLite）

### 1. config.py — 配置中心

功能极其简单：集中存放所有"硬编码"的配置常量。

| 常量 | 含义 |
|------|------|
| `BASE_DIR` | 自动算出 `backend/` 目录的绝对路径 |
| `DB_PATH` | SQLite 数据库文件放在 `backend/data.db` |
| `PORT` | Flask 服务监听端口 5000 |

**被谁调用？**
- `database.py` — 用它定位数据库文件
- `app.py` — 用它设置服务端口

---

### 2. database.py — 数据库连接与初始化

提供两个函数：

```python
def get_db_connection():   # 每次请求时打开一个连接
def init_db():             # 启动时创建表（如果不存在）
```

- `get_db_connection()`：返回一个 SQLite 连接，设置 `row_factory = sqlite3.Row`，这样查询结果可以用 `row["column_name"]` 的方式访问
- `init_db()`：检查并创建 `recognition_records` 表，包含 `id`、`number`、`confidence`、`created_at` 四个字段

**被谁调用？**
- `app.py` — 启动时调用 `init_db()` 建表
- `routes/recognition.py` 和 `routes/history.py` — 每次处理请求时调用 `get_db_connection()`

---

### 3. models.py — 数据模型

定义了一个数据类：

```python
@dataclass
class RecognitionRecord:
    id: Optional[int] = None
    number: int = 0
    confidence: float = 0.0
    created_at: Optional[str] = None
```

这是一个"类型声明"文件，描述一条识别记录应该有哪些字段。

**实际调用情况：** 在当前实现中，路由文件直接用字典和 SQL 操作数据，没有实例化这个类。它更多是文档性质的存在，为未来 ORM 化或类型检查预留。

---

### 4. routes/recognition.py — 识别结果提交接口

```python
@bp.route("/recognition", methods=["POST"])
def save_recognition():
    # 从 JSON body 中取出 number 和 confidence
    # 参数校验 → 写入 SQLite → 返回新记录的 id
```

**调用链路：**
1. 接收前端 `POST` 请求（body 为 `{"number": 3, "confidence": 0.9}`）
2. 校验 `number` 是否存在且为整数
3. 调用 `get_db_connection()` 获取数据库连接
4. 执行 `INSERT` 语句写入数据
5. 返回 `{success: true, data: {id: 1}}`

**被谁调用？** 前端 `api.js` 中的 `API.saveRecognition()`。

---

### 5. routes/history.py — 历史记录管理接口

三个接口：

| 路由 | 功能 | SQL 操作 |
|------|------|----------|
| `GET /api/history` | 查询全部历史（按时间倒序） | `SELECT ... ORDER BY created_at DESC` |
| `DELETE /api/history/<id>` | 删除单条记录 | `DELETE WHERE id = ?` |
| `POST /api/history/clear` | 清空全部记录 | `DELETE FROM recognition_records` |

**被谁调用？** 前端 `api.js` 中对应的三个方法。

---

### 6. routes/__init__.py — 路由模块导出

```python
from .recognition import bp as recognition_bp
from .history import bp as history_bp
__all__ = ["recognition_bp", "history_bp"]
```

作用：把分散在多个文件里的 Flask Blueprint 汇总导出，让 `app.py` 只需一行 `from routes import ...` 就能拿到所有路由。

---

### 7. app.py — Flask 应用入口

```python
def create_app():
    app = Flask(__name__, static_folder="../frontend", static_url_path="")
    # CORS 配置
    init_db()  # 建表
    app.register_blueprint(recognition_bp)
    app.register_blueprint(history_bp)

    @app.route("/")
    def index():
        return app.send_static_file("index.html")  # 返回前端页面
    return app
```

**核心逻辑：**
- 把 `frontend/` 目录注册为静态文件服务根目录，这样 Flask 自动托管 HTML/CSS/JS 文件
- 注册两个 Blueprint，把 API 路由挂载到 `/api/*`
- 根路由 `/` 直接返回 `index.html`
- `static_url_path=""` 的作用：让 `http://localhost:5000/css/style.css` 能直接访问到 `frontend/css/style.css`

**调用链路：** `run.py` → `create_app()` → `app.run()` 启动服务。

---

## 二、前端（浏览器端）

### 8. index.html — 页面骨架

关键结构：

```html
<!-- MediaPipe 官方 CDN，从 Google 服务器加载 -->
<script src="https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js"></script>
<script src="https://cdn.jsdelivr.net/npm/@mediapipe/camera_utils/camera_utils.js"></script>
<script src="https://cdn.jsdelivr.net/npm/@mediapipe/drawing_utils/drawing_utils.js"></script>

<!-- 按依赖顺序加载自己的 JS -->
<script src="js/ui.js"></script>      <!-- 纯工具，无依赖 -->
<script src="js/api.js"></script>     <!-- 纯网络，无依赖 -->
<script src="js/camera.js"></script>  <!-- 纯摄像头，无依赖 -->
<script src="js/gesture.js"></script> <!-- 纯手势算法，无依赖 -->
<script src="js/app.js"></script>     <!-- 协调者，依赖上面全部 -->
```

**两个关键图层：**
- `<video id="input_video">`：原始摄像头画面（被 CSS 镜像翻转）
- `<canvas id="output_canvas">`：覆盖在视频上的透明画布，用于绘制手部骨架
- 视觉上看两者是重叠的，视频提供画面，canvas 在上面绘制蓝色连线和红色关键点

---

### 9. style.css — 样式

**核心布局：**
- `main` 使用 `grid`：左侧 `camera-section`（1.2fr）+ 右侧 `result-section`（0.8fr）
- `.video-wrapper` 使用 `position: relative`，内部的 `video` 和 `canvas` 都是 `position: absolute`，所以它们精确重叠
- 视频和 canvas 都用 `transform: scaleX(-1)` 镜像翻转（让用户看画面时像照镜子一样自然）

**样式细节：**
- 深色主题（`#0f172a` 背景）
- 手势对照区用 6 宫格卡片展示 0-5
- 置信度条用渐变色（蓝到绿），宽度动态变化

---

### 10. ui.js — UI 更新模块

```javascript
const UI = {
    elements: {},        // 缓存所有 DOM 元素引用
    init() {},           // 一次性获取所有 DOM 元素
    updateNumberDisplay(number, confidence) {},  // 更新大数字 + 置信度条
    updateStatus(text) {},                         // 更新状态文字
    setCameraButtons(startEnabled, stopEnabled) {},// 启停按钮状态
    showCameraOverlay(show) {},                    // 显示/隐藏遮罩层
    renderHistoryList(records) {},                 // 渲染历史列表
    formatTime(timestamp) {},                      // 时间格式化
}
```

**设计模式：** 门面模式（Facade）。所有对 DOM 的操作都通过 `UI` 对象完成，其他模块不需要直接操作 `document.getElementById`。

**关键方法 `renderHistoryList`：**
- 遍历后端返回的记录数组
- 为每条记录生成 `<li class="history-item">`
- 每个条目的删除按钮绑定点击事件 → 调用 `window.App.onDeleteHistory(id)`
- 无数据时显示"暂无识别记录"

**被谁调用？** 只有 `app.js` 调用。

---

### 11. api.js — 后端 API 调用封装

```javascript
const API = {
    baseUrl: "http://localhost:5000",
    async saveRecognition(number, confidence) { /* fetch POST */ },
    async getHistory() { /* fetch GET */ },
    async deleteRecord(id) { /* fetch DELETE */ },
    async clearHistory() { /* fetch POST */ },
}
```

**为什么需要封装？** 把 `fetch` 的样板代码（设置 headers、处理 URL、解析 JSON）集中起来，让 `app.js` 调用时只需一行。

**被谁调用？** 只有 `app.js`。

---

### 12. camera.js — 摄像头控制

```javascript
const CameraModule = {
    videoElement: null,   // <video> 标签引用
    camera: null,         // MediaPipe 的 Camera 实例
    running: false,       // 状态标记

    init(videoElement) {},    // 保存 video 标签引用
    async start(onFrame) {},  // 创建 Camera 实例并启动
    stop() {},                // 停止摄像头
}
```

**调用 MediaPipe Camera utils：**

```javascript
this.camera = new Camera(this.videoElement, {
    onFrame: async () => {
        if (onFrame) await onFrame();  // 每帧回调
    },
    width: 640,
    height: 480,
});
await this.camera.start();
```

**关键设计：** `start()` 接收一个 `onFrame` 回调函数，摄像头以约 30fps 的频率调用它。`app.js` 传入的回调是 `async () => { await GestureModule.processFrame(...) }`，即每帧把当前视频帧传给 MediaPipe 处理。

**被谁调用？** 只有 `app.js`。

---

### 13. gesture.js — 手势检测与识别（核心算法）

这是整个项目最复杂的文件，包含三个职责：

#### （1）MediaPipe Hands 初始化和骨架绘制

```javascript
init(canvasElement) {
    this.hands = new Hands({ locateFile: ... });  // 加载模型文件
    this.hands.setOptions({
        maxNumHands: 1,              // 只检测一只手
        modelComplexity: 1,          // 中等复杂度
        minDetectionConfidence: 0.7, // 检测置信度阈值
        minTrackingConfidence: 0.5,  // 追踪置信度阈值
    });
    this.hands.onResults((results) => this.onResults(results));
}
```

`onResults` 回调在每次 MediaPipe 处理完一帧后被调用：
- `results.multiHandLandmarks[0]` 包含 21 个归一化坐标点（x, y, z 都在 0-1 范围）
- 使用 `drawConnectors` 和 `drawLandmarks` 在 canvas 上画骨架

#### （2）数字识别算法 `recognizeNumber`

```javascript
countExtendedFingers(landmarks) {
    // 大拇指：距离法
    const thumbTipDist = distance(thumbTip, wrist);
    const thumbMcpDist = distance(thumbMcp, wrist);
    if (thumbTipDist > thumbMcpDist * 1.3) count++;

    // 其他四指：y 坐标比较（指尖比指关节更高 = 伸直）
    if (landmarks[8].y  < landmarks[6].y)  count++;  // 食指
    if (landmarks[12].y < landmarks[10].y) count++;  // 中指
    if (landmarks[16].y < landmarks[14].y) count++;  // 无名指
    if (landmarks[20].y < landmarks[18].y) count++;  // 小指

    return count;  // 0-5，直接映射为数字
}
```

**关键点索引图（MediaPipe Hands）：**

```
4(拇指尖)              8(食指尖)
 |                    |
3(拇指IP)  5(食指MCP) 6(食指PIP)
 |         |          |
2(拇指MCP)            |
 |                   12(中指尖)
0(手腕)              ...
```

#### （3）防抖逻辑 `handleDebouncing`

```javascript
// 状态机
currentNumber       // 当前检测到的数字
stableFrames        // 该数字已连续多少帧
DEBOUNCE_FRAMES=25  // 阈值：约1秒
lastPublishedNumber // 上次确认并上报的数字

handleDebouncing(number) {
    if (number === null) {
        // 手移开了 → 计数 noHandFrames
        // 超过阈值后允许重复识别同一数字
        return;
    }

    if (number === currentNumber) {
        stableFrames++;
        if (stableFrames >= 25 && number !== lastPublishedNumber) {
            // 触发确认！调用 onRecognized 回调
            lastPublishedNumber = number;
            onRecognized(number);
        }
    } else {
        // 数字变了，重置计数
        currentNumber = number;
        stableFrames = 1;
    }
}
```

**双回调设计：**
- `onTrackingUpdate(number, confidence)`：每帧调用，用于实时更新 UI 显示（防抖前，给用户即时反馈）
- `onRecognized(number)`：防抖确认后调用，用于保存结果到后端

**被谁调用？** `app.js` 调用 `init()` 和 `processFrame()`；`gesture.js` 内部由 MediaPipe 引擎触发 `onResults`。

---

### 14. app.js — 应用协调者

这是前端的"总控"，负责把所有模块串联起来：

```javascript
const App = {
    init() {
        // 1. 初始化 UI（获取 DOM 元素）
        UI.init();

        // 2. 初始化摄像头和手势模块
        CameraModule.init(videoElement);
        GestureModule.init(canvasElement);

        // 3. 注册双回调
        GestureModule.setCallbacks(
            (number) => this.onRecognized(number),           // 防抖后
            (number, confidence) => this.onTrackingUpdate(number, confidence) // 每帧
        );

        // 4. 绑定按钮事件
        UI.elements.startBtn.addEventListener("click", () => this.startCamera());
        UI.elements.stopBtn.addEventListener("click", () => this.stopCamera());
        ...

        // 5. 加载历史记录
        this.loadHistory();
    },

    async startCamera() {
        // 启动摄像头，传入每帧回调：把视频帧推给 MediaPipe
        await CameraModule.start(async () => {
            await GestureModule.processFrame(CameraModule.videoElement);
        });
    },

    onTrackingUpdate(number, confidence) {
        UI.updateNumberDisplay(number, confidence);  // 实时更新
    },

    async onRecognized(number) {
        UI.updateStatus(`已确认识别: ${number}`);
        await API.saveRecognition(number, 0.9);  // 保存到后端
        await this.loadHistory();                // 刷新历史列表
    },

    async loadHistory() {
        const resp = await API.getHistory();
        UI.renderHistoryList(resp.data);
    },
}
```

---

## 三、启动文件

### 15. run.py — 一键启动

```python
sys.path.insert(0, backend_dir)  # 把 backend/ 加入 Python 路径
from backend.app import create_app
app = create_app()
app.run(host="0.0.0.0", port=5000)
```

**为什么需要这个文件？**

如果直接在 `backend/app.py` 中启动，由于 `app.py` 内部使用了相对导入（`from routes import ...`），从项目根目录运行 `python backend/app.py` 时 Python 路径不包含 `backend/`，会导致导入失败。`run.py` 位于项目根目录，显式把 `backend/` 加入 `sys.path`，解决了模块导入问题。

---

## 四、完整调用链路（端到端）

### 识别一个数字的完整流程

```
用户比划"3"手势
  → 摄像头捕获视频帧
    → CameraModule 的 onFrame 回调触发
      → GestureModule.processFrame(video)
        → MediaPipe Hands 分析帧 → 返回 21 个关键点
          → gesture.js 绘制骨架到 canvas
          → countExtendedFingers() → 检测到 3 根手指伸直 → 数字 3
          → handleDebouncing()
            ├── 第 1-24 帧：stableFrames 累加，不上报
            └── 第 25 帧：stableFrames >= 25，触发 onRecognized(3)
                  → App.onRecognized(3)
                    ├── UI.updateStatus("已确认识别: 3")
                    ├── API.saveRecognition(3, 0.9)
                    │     → fetch POST /api/recognition
                    │       → backend/routes/recognition.py
                    │         → INSERT INTO recognition_records
                    │           → 返回 {success: true, data: {id: 6}}
                    └── App.loadHistory()
                          → API.getHistory()
                            → GET /api/history
                              → backend/routes/history.py
                                → SELECT ... ORDER BY created_at DESC
                                  → 返回记录列表
                          → UI.renderHistoryList(records)
                            → DOM 更新，历史列表顶部新增"3"
```

整个流程大约耗时 1 秒（25 帧防抖），用户会看到数字先实时闪烁变化，稳定后定格并保存到历史记录。

---

### 前端调用关系总图

```
index.html
  ├── 加载 MediaPipe CDN (全局对象: Hands, Camera, drawConnectors...)
  ├── 加载 ui.js → 创建全局 UI 对象
  ├── 加载 api.js → 创建全局 API 对象
  ├── 加载 camera.js → 创建全局 CameraModule 对象
  ├── 加载 gesture.js → 创建全局 GestureModule 对象
  └── 加载 app.js → 创建全局 App 对象，DOMContentLoaded 时调用 App.init()

App.init()
  ├── UI.init()                  // ui.js
  ├── CameraModule.init()        // camera.js
  ├── GestureModule.init()       // gesture.js
  │     └── 内部注册 MediaPipe Hands.onResults
  ├── GestureModule.setCallbacks(onRecognized, onTrackingUpdate)
  ├── 绑定按钮事件
  └── API.getHistory()           // api.js → 后端 history.py
        └── UI.renderHistoryList()  // ui.js

用户点击"启动摄像头"
  └── App.startCamera()
        └── CameraModule.start(onFrame)
              └── onFrame 循环（30次/秒）
                    └── GestureModule.processFrame(video)
                          └── MediaPipe 引擎处理 → 触发 onResults
                                ├── 绘制骨架（gesture.js）
                                ├── recognizeNumber() → 数字（gesture.js）
                                ├── handleDebouncing()（gesture.js）
                                │     └── 防抖通过 → onRecognized(number)
                                │           ├── API.saveRecognition() → 后端
                                │           └── this.loadHistory()
                                └── onTrackingUpdate(number, conf) → UI.update
```
