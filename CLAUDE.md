# 手势数字识别系统

## 项目概述

基于摄像头的实时手势数字识别 Web 应用。用户在浏览器前比划 0-9 的手势，系统自动识别并在页面上显示结果，同时保存识别历史。

**核心流程：** 浏览器获取摄像头 → MediaPipe 检测手部 21 个关键点 → 前端算法判断手指伸直数量 → 映射为数字 → 结果展示 + 后端持久化。

---

## 技术栈

| 层级 | 技术 | 用途 |
|------|------|------|
| 前端 | HTML5 + Vanilla JS | 页面渲染与交互 |
| 前端 | MediaPipe Hands (JS) | 手部关键点实时检测 |
| 后端 | Flask (Python) | REST API 服务 |
| 数据 | SQLite | 识别历史记录存储 |

**关键依赖：**
- 前端 CDN: `@mediapipe/hands`, `@mediapipe/camera_utils`, `@mediapipe/drawing_utils`
- 后端 pip: `flask`, `flask-cors`

---

## 目录结构

```
gesture_number_recognition/
├── backend/
│   ├── app.py              # Flask 入口，注册路由
│   ├── config.py           # 配置常量（端口、数据库路径）
│   ├── database.py         # SQLite 连接与表初始化
│   ├── models.py           # RecognitionRecord 数据模型
│   ├── requirements.txt    # Python 依赖
│   └── routes/
│       ├── __init__.py
│       ├── recognition.py  # POST /api/recognition — 提交识别结果
│       └── history.py      # GET /api/history, DELETE /api/history/<id>, POST /api/history/clear
├── frontend/
│   ├── index.html          # 主页面：视频区 + 结果面板 + 历史列表
│   ├── css/
│   │   └── style.css       # 布局与样式
│   └── js/
│       ├── app.js          # 主逻辑：页面初始化、模块协调
│       ├── camera.js       # 摄像头启动/关闭
│       ├── gesture.js      # MediaPipe 配置、手部检测、数字判断算法
│       ├── api.js          # fetch 封装：调用后端 API
│       └── ui.js           # DOM 更新：数字显示、历史列表渲染、置信度条
├── run.py                  # 启动脚本：python run.py → 启动 Flask 并打印访问地址
└── README.md               # 使用说明（如何安装、启动）
```

---

## 其他

### 手势规则（自定义）
基于 MediaPipe 21 个手部关键点，判断手指是否伸直（指尖 y 坐标 < 近端指关节 y 坐标，大拇指用 x 坐标判断），统计伸直手指数量映射为数字：
- 0 根 = 0，1 根 = 1，...，5 根 = 5
- 6-9 后续通过扩展规则实现

### 防抖机制
同一数字需连续稳定识别约 1 秒（约 30 帧）才确认为一次有效结果，避免手部微小抖动导致的误触发。

### API 规范
所有接口返回 JSON，格式：`{ "success": bool, "data": any, "message": string }`

### 开发约定
- 前端纯原生 JS，不引入框架
- 后端使用 Flask Blueprint 组织路由
- 数据库操作使用参数化查询防注入
- 注释说明 WHY 而非 WHAT

---

## 分步实现计划

项目拆为 6 个阶段，每阶段独立可验证，按依赖顺序推进。

### 第一阶段：后端骨架（无依赖）
目标：Flask 服务跑通，API 可响应，数据库可读写。

| 步骤 | 内容 | 输出 |
|------|------|------|
| 1.1 | 创建 `requirements.txt` | 依赖清单 |
| 1.2 | 创建 `config.py` | 端口、数据库路径等常量 |
| 1.3 | 创建 `database.py` | SQLite 连接 + `recognition_records` 表初始化 |
| 1.4 | 创建 `models.py` | `RecognitionRecord` 模型类 |
| 1.5 | 创建 `routes/recognition.py` | `POST /api/recognition` — 保存识别结果 |
| 1.6 | 创建 `routes/history.py` | `GET /api/history`, `DELETE /api/history/<id>`, `POST /api/history/clear` |
| 1.7 | 创建 `app.py` | Flask 入口，注册 Blueprint，配置 CORS |
| 1.8 | 启动并 API 自测 | curl 测试所有接口返回正常 |

**验收标准：** `python backend/app.py` 启动后，curl 测试 4 个 API 均返回预期 JSON。

### 第二阶段：前端页面结构（无依赖）
目标：页面布局完成，UI 元素就位。

| 步骤 | 内容 | 输出 |
|------|------|------|
| 2.1 | 创建 `frontend/index.html` | 三栏布局：摄像头区、结果面板、历史列表 |
| 2.2 | 创建 `frontend/css/style.css` | 样式：视频框、大数字显示、历史列表、置信度条 |
| 2.3 | 创建 `frontend/js/ui.js` | DOM 更新函数：显示数字、渲染历史列表、更新置信度 |

**验收标准：** 用浏览器打开 HTML（无需后端），页面布局正确，UI 元素齐全。

### 第三阶段：摄像头与 MediaPipe（依赖第二阶段）
目标：浏览器能打开摄像头，实时检测并绘制手部骨架。

| 步骤 | 内容 | 输出 |
|------|------|------|
| 3.1 | 创建 `frontend/js/camera.js` | `getUserMedia()` 启动/关闭摄像头，视频流绑定到 `<video>` |
| 3.2 | 创建 `frontend/js/gesture.js` | 引入 MediaPipe Hands，配置检测参数 |
| 3.3 | 集成绘制骨架 | 使用 `drawing_utils` 在 canvas 上实时绘制 21 个关键点 |
| 3.4 | 创建 `frontend/js/app.js` | 页面初始化，协调 camera.js 与 gesture.js |

**验收标准：** 打开页面，允许摄像头后，能看到视频画面并在手上看到 MediaPipe 绘制的骨架连线。

### 第四阶段：识别算法与防抖（依赖第三阶段）
目标：能正确识别数字，防抖避免误触发。

| 步骤 | 内容 | 输出 |
|------|------|------|
| 4.1 | 实现手指伸直判断 | gesture.js 中：食指/中指/无名指/小指向指尖 y < PIP y，大拇指用 x 坐标 |
| 4.2 | 实现数字映射 | 统计伸直手指数量 → 0-5 数字 |
| 4.3 | 实现防抖机制 | 同一数字需连续 30 帧（约 1 秒）一致才触发一次 `onRecognized` |
| 4.4 | 结果上屏 | 防抖确认后，数字显示到结果面板，置信度取 MediaPipe 得分 |

**验收标准：** 在摄像头前比划手势，页面稳定显示正确数字，手抖或切换过程不产生乱跳数字。

### 第五阶段：前后端联调（依赖第一、四阶段）
目标：识别结果保存到后端，历史记录可展示/删除。

| 步骤 | 内容 | 输出 |
|------|------|------|
| 5.1 | 创建 `frontend/js/api.js` | fetch 封装：`saveRecognition()`, `getHistory()`, `deleteRecord()`, `clearHistory()` |
| 5.2 | 结果持久化 | 防抖确认后调用 `saveRecognition()` 提交到后端 |
| 5.3 | 历史列表展示 | 页面加载时拉取历史，`ui.js` 渲染列表 |
| 5.4 | 历史操作 | 单条删除、清空全部功能绑定按钮事件 |

**验收标准：** 比划手势 → 结果面板显示数字 → 历史列表自动追加 → 刷新页面历史仍在 → 可删除/清空。

### 第六阶段：收尾（依赖前五阶段）
目标：一键启动，文档齐全。

| 步骤 | 内容 | 输出 |
|------|------|------|
| 6.1 | 创建 `run.py` | 启动 Flask，打印本地访问地址 |
| 6.2 | 创建 `README.md` | 安装步骤、启动命令、使用说明、手势对照图 |
| 6.3 | 全流程测试 | 0-5 各数字逐一测试，验证识别准确率和历史功能 |

**验收标准：** 执行 `python run.py` → 浏览器访问 → 全流程功能正常。

### 阶段依赖图

```
第一阶段 ──┐
           ├──→ 第五阶段 ──→ 第六阶段
第二阶段 ──┤     ↑
           │     |
第三阶段 ──┘     |
           ↑     |
第四阶段 ──┘─────┘
```
