## 1. 架构设计

```mermaid
flowchart TB
    subgraph "硬件层"
        "PLC/传感器"
    end
    subgraph "数据层"
        "Redis Pub/Sub"
    end
    subgraph "后端服务"
        "Express + ws"
        "Redis 订阅服务"
        "WebSocket 推送服务"
        "模拟数据发射器"
    end
    subgraph "前端应用"
        "React 18"
        "Three.js 3D 引擎"
        "WebSocket 客户端"
        "状态管理 Zustand"
    end

    "PLC/传感器" --> "Redis Pub/Sub"
    "Redis Pub/Sub" --> "Redis 订阅服务"
    "Redis 订阅服务" --> "WebSocket 推送服务"
    "模拟数据发射器" --> "Redis Pub/Sub"
    "WebSocket 推送服务" --> "WebSocket 客户端"
    "WebSocket 客户端" --> "状态管理 Zustand"
    "状态管理 Zustand" --> "Three.js 3D 引擎"
    "Three.js 3D 引擎" --> "React 18"
```

## 2. 技术说明

- **前端**：React 18 + Three.js + @react-three/fiber + @react-three/drei + @react-three/postprocessing + Zustand + TailwindCSS 3 + Vite
- **初始化工具**：Vite
- **后端**：Express 4 + ws（WebSocket）+ ioredis
- **数据库**：Redis（Pub/Sub 消息通道 + 状态缓存）
- **模拟数据**：内置模拟数据发射器，定时向 Redis 频道推送堆垛机坐标和货位状态，无需真实硬件即可完整演示

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 3D 孪生监控台主页面（全屏 3D 场景 + 信息面板） |

## 4. API 定义

### 4.1 WebSocket 消息协议

#### 堆垛机坐标推送（服务端 → 客户端）

```typescript
interface CranePositionMessage {
  type: "crane_position"
  craneId: string
  x: number
  y: number
  z: number
  speed: number
  taskStatus: "IDLE" | "MOVING" | "LOADING" | "UNLOADING" | "ERROR"
  timestamp: number
}
```

#### 货位状态推送（服务端 → 客户端）

```typescript
interface SlotStatusMessage {
  type: "slot_status"
  slotId: string
  status: "EMPTY" | "OCCUPIED" | "RESERVED" | "ERROR"
  timestamp: number
}
```

#### 告警推送（服务端 → 客户端）

```typescript
interface AlarmMessage {
  type: "alarm"
  alarmId: string
  level: "INFO" | "WARNING" | "CRITICAL"
  message: string
  timestamp: number
}
```

#### 初始状态快照（服务端 → 客户端，连接时发送）

```typescript
interface SnapshotMessage {
  type: "snapshot"
  cranes: CranePositionMessage[]
  slots: SlotStatusMessage[]
}
```

### 4.2 HTTP API

| 方法 | 路径 | 用途 |
|------|------|------|
| GET | /api/status | 获取系统当前状态快照 |
| GET | /api/slots | 获取所有货位状态 |
| GET | /api/cranes | 获取所有堆垛机状态 |

## 5. 服务器架构图

```mermaid
flowchart LR
    subgraph "Express Server"
        "HTTP Controller" --> "Status Service"
        "WebSocket Handler" --> "Status Service"
        "Status Service" --> "Redis Subscriber"
        "Redis Subscriber" --> "ioredis"
    end
    subgraph "Simulator"
        "Data Emitter" --> "ioredis"
    end
    "ioredis" --> "Redis Server"
```

## 6. 数据模型

### 6.1 数据模型定义

```mermaid
erDiagram
    "Crane" {
        string craneId PK
        float x
        float y
        float z
        float speed
        string taskStatus
        number timestamp
    }
    "Slot" {
        string slotId PK
        string row
        string column
        string layer
        string status
        number timestamp
    }
    "Alarm" {
        string alarmId PK
        string level
        string message
        number timestamp
    }
```

### 6.2 Redis 频道设计

| 频道名 | 消息类型 | 说明 |
|--------|----------|------|
| asrs:crane:position | CranePositionMessage | 堆垛机坐标实时推送 |
| asrs:slot:status | SlotStatusMessage | 货位状态变更推送 |
| asrs:alarm | AlarmMessage | 告警消息推送 |

### 6.3 Redis 键设计

| 键模式 | 类型 | 说明 |
|--------|------|------|
| asrs:crane:{craneId} | Hash | 堆垛机当前状态缓存 |
| asrs:slot:{slotId} | Hash | 货位当前状态缓存 |
| asrs:alarms:active | List | 活跃告警列表 |

## 7. 项目目录结构

```
ay9/
├── client/                    # 前端 React 应用
│   ├── src/
│   │   ├── components/
│   │   │   ├── Scene.tsx      # 3D 主场景
│   │   │   ├── Shelves.tsx    # 货架组件
│   │   │   ├── Crane.tsx      # 堆垛机组件
│   │   │   ├── Slots.tsx      # 货位方块组件
│   │   │   ├── Floor.tsx      # 地面网格组件
│   │   │   ├── InfoPanel.tsx  # 右侧信息面板
│   │   │   ├── TopBar.tsx     # 顶部状态栏
│   │   │   └── AlarmToast.tsx # 告警通知
│   │   ├── store/
│   │   │   └── useStore.ts    # Zustand 状态管理
│   │   ├── hooks/
│   │   │   └── useWebSocket.ts
│   │   ├── App.tsx
│   │   └── main.tsx
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   └── tailwind.config.js
├── server/                    # 后端 Node 服务
│   ├── src/
│   │   ├── index.ts           # 入口文件
│   │   ├── redis.ts           # Redis 连接与订阅
│   │   ├── ws.ts              # WebSocket 管理
│   │   ├── routes.ts          # HTTP 路由
│   │   └── simulator.ts       # 模拟数据发射器
│   ├── package.json
│   └── tsconfig.json
├── docker-compose.yml         # Redis 容器
└── .trae/
    └── documents/
```
