# 手势数字识别系统

基于电脑摄像头的实时手势数字识别 Web 应用。使用 MediaPipe Hands 在浏览器端检测手部关键点，通过手指伸直数量判断数字 0-5。

## 功能

- 实时摄像头手势识别
- 支持数字 0-5 的识别
- 识别历史记录保存与查看
- 防抖机制避免误触发
- 手部骨架实时绘制

## 环境要求

- Python 3.9+
- conda
- 现代浏览器（Chrome / Edge / Firefox）
- 摄像头

## 安装

```bash
# 1. 进入项目目录
cd gesture_number_recognition

# 2. 创建 conda 环境
conda create -n gesture python=3.9 -y
conda activate gesture

# 3. 安装依赖
pip install -r backend/requirements.txt
```

## 启动

```bash
# 在 conda gesture 环境中
python run.py
```

服务启动后，浏览器访问 `http://localhost:5000`。

## 使用

1. 点击「启动摄像头」按钮
2. 允许浏览器使用摄像头权限
3. 在摄像头前比划手势：
   - **0**: 握拳（0 根手指伸直）
   - **1**: 伸出 1 根手指
   - **2**: 伸出 2 根手指
   - **3**: 伸出 3 根手指
   - **4**: 伸出 4 根手指
   - **5**: 伸出 5 根手指
4. 同一手势保持稳定约 1 秒后，系统确认识别结果并保存到历史记录

## 手势对照

| 数字 | 手势描述 |
|------|----------|
| 0 | 握拳，所有手指弯曲 |
| 1 | 伸直食指 |
| 2 | 伸直食指和中指 |
| 3 | 伸直食指、中指、无名指 |
| 4 | 伸直食指、中指、无名指、小指 |
| 5 | 伸直全部 5 根手指 |

## 项目结构

```
gesture_number_recognition/
├── backend/          # Flask 后端
├── frontend/         # 前端页面
├── run.py            # 启动脚本
└── README.md         # 本文档
```

## 技术栈

- **前端**: HTML5, Vanilla JS, MediaPipe Hands
- **后端**: Flask, SQLite
