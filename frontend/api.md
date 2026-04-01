# 智能辅导系统 - 后端 API 文档 (V1.0)

## 1. 概述

本文档旨在为智能辅导系统的前端开发提供后端API接口的详细规范。API 基于 RESTful 架构风格设计，使用 JSON 格式进行数据交换，并采用标准的 HTTP 状态码来表示请求结果。

### 1.1. 基础 URL

所有 API 的基础 URL 路径为：
`https://api.yourdomain.com/v1`

### 1.2. 认证方式

所有需要用户身份认证的接口，都需要在 HTTP 请求头 (Header) 中携带 `Authorization` 字段。

- **Header**: `Authorization: Bearer <YOUR_AUTH_TOKEN>`

`YOUR_AUTH_TOKEN` 是用户在登录成功后获取的认证令牌 (JWT)。

### 1.3. 数据结构

API 的请求和响应体中使用的 JSON 数据结构与前端接口定义保持一致。

- `User`: 用户信息
```json
interface User {
  id: string;
  name: string;
  avatarUrl?: string;
}
```
- `KnowledgeTag`: 知识点标签
```json
interface KnowledgeTag {
  id: string; // 知识点的唯一ID
  name: string; // 知识点的名称
  content：string;//知识点概念
}
```
- `Message`: 单条对话消息
```json
interface Message {
  id: string;
  role: 'user' | 'model';
  content: string; // 消息内容 (支持Markdown/LaTeX)
  timestamp: string;
}
```
- `Conversation`: 完整对话历史
```json
interface Conversation {
  id: string;
  userId: string;
  title: string; // 对话标题，例如 "求函数极值"
  messages: Message[];
  knowledgeTags: KnowledgeTag[];
  createdAt: string;
  updatedAt: string;
}
```
- `RecommendedProblem`: 推荐题目
```json
interface RecommendedProblem {
  id: string;
  title: string;
  description: string;
  knowledgeTags: KnowledgeTag[]; // 关联的知识点
}
```
- `KnowledgeGraphNode`: 知识图谱节点
```json
interface KnowledgeGraphNode {
  id: string;
  name: string;
  dependencies: string[]; // 前置知识点ID
}
```
---

## 2. 用户模块 (User)

### 2.1. 用户登录/注册

此端点用于用户认证。在首次请求时，如果用户不存在，系统将自动创建新用户并返回Token；如果用户已存在，则直接返回Token。

- **Endpoint**: `POST /auth/login`
- **Method**: `POST`
- **认证**: 否
- **描述**: 使用第三方认证服务（如微信、Google等）的code进行登录或注册。

**Request Body:**

```json
{
  "provider": "wechat", // 或 "google", "phone" 等
  "code": "SOME_CODE_FROM_PROVIDER" // 从认证服务商获取的授权码
}
```

**Success Response (200 OK):**

```json
{
  "token": "ey...", // JWT 认证令牌
  "user": {
    "id": "user-uuid-123",
    "name": "张三",
    "avatarUrl": "[https://example.com/avatar.png](https://example.com/avatar.png)"
  }
}
```

**Error Response (401 Unauthorized):**

```json
{
  "error": "Invalid authentication code"
}
```

### 2.2. 获取当前用户信息

- **Endpoint**: `GET /users/me`
- **Method**: `GET`
- **认证**: 是
- **描述**: 获取当前已登录用户的详细信息。

**Success Response (200 OK):**

```json
{
  "id": "user-uuid-123",
  "name": "张三",
  "avatarUrl": "[https://example.com/avatar.png](https://example.com/avatar.png)"
}
```

---

## 3. 对话模块 (Conversation)

### 3.1. 获取历史对话列表

- **Endpoint**: `GET /conversations`
- **Method**: `GET`
- **认证**: 是
- **描述**: 获取当前用户的所有历史对话列表，按更新时间倒序排列，支持分页。

**Query Parameters:**

| 参数 | 类型 | 是否必须 | 描述 | 默认值 |
| :--- | :--- | :--- | :--- | :--- |
| `page` | `integer` | 否 | 页码 | 1 |
| `limit` | `integer` | 否 | 每页数量 | 15 |

**Success Response (200 OK):**

```json
{
  "total": 5,
  "page": 1,
  "limit": 15,
  "data": [
    {
      "id": "conv-uuid-456",
      "userId": "user-uuid-123",
      "title": "求函数极值",
      "knowledgeTags": [{"id": "kt-001", "name": "导数应用", "content": "导数的概念" }],
      "createdAt": "2024-10-01T10:00:00Z",
      "updatedAt": "2024-10-01T10:05:00Z"
    },
    {
      "id": "conv-uuid-789",
      "userId": "user-uuid-123",
      "title": "解一元二次方程",
      "knowledgeTags": [{"id": "kt-002", "name": "一元二次方程"，"content": "一元二次方程的概念"}],
      "createdAt": "2024-09-30T11:00:00Z",
      "updatedAt": "2024-09-30T11:02:00Z"
    }
  ]
}
```

### 3.2. 创建新对话并发起提问

- **Endpoint**: `POST /conversations`
- **Method**: `POST`
- **认证**: 是
- **描述**: 当用户发起一个新的问题时调用。系统将创建一个新的对话，并返回包含用户问题和模型首次回答的消息。

**Request Body:**

```json
{
  "content": "如何求函数 f(x) = x^3 - 3x 的极值？"
}
```

**Success Response (201 Created):**

返回完整的对话对象，其中 `messages` 数组包含用户的提问和AI模型的首次回答。

```json
{
  "id": "conv-uuid-abc",
  "userId": "user-uuid-123",
  "title": "求函数 f(x) = x^3 - 3x 的极值", // AI模型生成的标题
  "messages": [
    {
      "id": "msg-uuid-001",
      "role": "user",
      "content": "如何求函数 f(x) = x^3 - 3x 的极值？",
      "timestamp": "2024-10-02T12:00:00Z"
    },
    {
      "id": "msg-uuid-002",
      "role": "model",
      "content": "好的，这是一个关于求函数极值的问题。首先，我们需要对函数求导...",
      "timestamp": "2024-10-02T12:00:02Z"
    }
  ],
  "knowledgeTags": [
    {"id": "kt-001", "name": "导数应用"，"content": "导数的概念"},
    {"id": "kt-003", "name": "函数极值"，"content": "函数极值的概念"}
  ],
  "createdAt": "2024-10-02T12:00:00Z",
  "updatedAt": "2024-10-02T12:00:02Z"
}
```

### 3.3. 获取指定对话的完整内容

- **Endpoint**: `GET /conversations/:conversationId`
- **Method**: `GET`
- **认证**: 是
- **描述**: 根据对话ID获取一个对话的全部历史消息。

**URL Parameters:**

| 参数 | 类型 | 描述 |
| :--- | :--- | :--- |
| `conversationId` | `string` | 对话的唯一ID |

**Success Response (200 OK):**

返回与 `POST /conversations` 响应结构相同的完整对话对象。

### 3.4. 在现有对话中追加消息

- **Endpoint**: `POST /conversations/:conversationId/messages`
- **Method**: `POST`
- **认证**: 是
- **描述**: 在一个已经存在的对话中，用户追加一条新消息。

**URL Parameters:**

| 参数 | 类型 | 描述 |
| :--- | :--- | :--- |
| `conversationId` | `string` | 对话的唯一ID |

**Request Body:**

```json
{
  "content": "那导数等于0的点就是极值点吗？"
}
```

**Success Response (201 Created):**

返回由AI模型生成的新消息对象。前端可以将此消息追加到现有消息列表中。

```json
{
  "id": "msg-uuid-003",
  "role": "model",
  "content": "不完全是。导数等于0的点是“驻点”，它只是可能是极值点。我们还需要通过二阶导数或者观察一阶导数在驻点左右的符号变化来判断...",
  "timestamp": "2024-10-02T12:05:03Z"
}
```

### 3.5. 删除对话

- **Endpoint**: `DELETE /conversations/:conversationId`
- **Method**: `DELETE`
- **认证**: 是
- **描述**: 删除一条完整的对话记录。

**URL Parameters:**

| 参数 | 类型 | 描述 |
| :--- | :--- | :--- |
| `conversationId` | `string` | 对话的唯一ID |

**Success Response (204 No Content):**

请求成功，响应体为空。

---

## 4. 推荐与知识图谱模块

### 4.1. 获取推荐题目

- **Endpoint**: `GET /recommendations/problems`
- **Method**: `GET`
- **认证**: 是
- **描述**: 根据最近一次对话中涉及的知识点，为用户推荐相关的练习题。

**Query Parameters:**

| 参数 | 类型 | 是否必须 | 描述 |
| :--- | :--- | :--- | :--- |
| `conversationId` | `string` | 是 | 用于生成推荐的对话ID |

**Success Response (200 OK):**

```json
{
  "data": [
    {
      "id": "problem-uuid-111",
      "title": "求 f(x) = sin(x) + cos(x) 在 [0, 2π] 上的最大值和最小值",
      "description": "本题考察利用导数求解三角函数在闭区间上的最值问题。",
      "knowledgeTags": [
        {"id": "kt-001", "name": "导数应用"},
        {"id": "kt-005", "name": "三角函数"}
      ]
    },
    {
      "id": "problem-uuid-222",
      "title": "讨论函数 g(x) = ln(x)/x 的单调性",
      "description": "本题考察利用导数判断函数的单调区间。",
      "knowledgeTags": [
        {"id": "kt-001", "name": "导数应用"},
        {"id": "kt-006", "name": "函数单调性"}
      ]
    }
  ]
}
```

### 4.2. 获取知识图谱

- **Endpoint**: `GET /knowledge-graph`
- **Method**: `GET`
- **认证**: 否 (通常知识图谱是公开数据)
- **描述**: 获取整个知识图谱的结构，用于前端进行可视化展示。

**Success Response (200 OK):**

```json
{
  "nodes": [
    {
      "id": "kt-001",
      "name": "导数应用",
      "dependencies": ["kt-010"]
    },
    {
      "id": "kt-010",
      "name": "导数定义",
      "dependencies": ["kt-011"]
    },
    {
      "id": "kt-011",
      "name": "函数与极限",
      "dependencies": []
    }
  ]
}
