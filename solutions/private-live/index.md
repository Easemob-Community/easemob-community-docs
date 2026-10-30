# 私域直播技术方案

> **版本**：v2.0（基于环信官方文档核实，核实日期 2026-10-30）
>
> **面向对象**：前端、后端、运维
>
> **核心目标**：拿到本方案后，前端知道集成什么 SDK、调什么接口；后端知道封装什么环信 REST API、如何接入用户注册、创建聊天室、发送消息。

---

## 一、文档概述

### 1.1 目标与范围

本版覆盖：

- **H5 主播端**：OBS 推流 + 环信互动（监看 + 弹幕）
- **H5 观众页**：声网 agora-fls-sdk 拉流 + 环信互动
- **小程序 / UniApp 观众端**：WebView 内嵌 H5 观众页

音视频推流由 **OBS** 等第三方软件通过 RTMP 完成，本方案仅对拉流侧做必要说明。具体推/拉流细节、码率配置、弱网策略等请参阅声网官方文档，本方案不做展开。

### 1.2 术语表

| 术语 | 说明 |
|------|------|
| 业务房间 ID | 业务系统内部维护的直播间唯一标识 |
| chatroomId | 环信聊天室 ID，与业务房间 ID 绑定 |
| username | 环信用户 ID，建议与业务用户 ID 保持一致或建立映射 |
| App Token | 服务端调用环信 REST API 的鉴权令牌 |
| User Token | 前端 Web SDK 登录环信的鉴权令牌 |
| customEvent | 自定义消息的事件类型标识，如 `gift`、`redpacket`、`heat` |
| chatroom_msg_level | 聊天室消息优先级：`high` / `normal` / `low` |
| ext | 消息扩展字段，用于携带头像、昵称、发送频次等自定义属性 |

### 1.3 技术选型

| 层级 | 技术项 | 版本/说明 |
|------|--------|-----------|
| 主播互动 | 环信 Web SDK | v5.x，支持 Web/小程序/uni-app |
| 观众互动 | 环信 Web SDK | v5.x，支持 Web/小程序/uni-app |
| 观众拉流 | 声网 agora-fls-sdk | H5 观众页拉流（npm 包名 `agora-fls-sdk`） |
| 服务端（Java） | 环信 Server SDK 2.0 | 官方提供 |
| 服务端（Go/Node.js） | 自封装 REST Client | 环信无官方 Go/Node SDK，需基于 RESTful API 自行封装 |
| 推流 | OBS / 第三方推流软件 | RTMP 推流至声网，本方案不涉及 |

---

## 二、总体架构设计

### 2.1 系统架构

```text
┌─────────────────────────────────────────────────────────────┐
│                        推流侧                               │
│  ┌─────────────┐                                            │
│  │  OBS 推流   │ ──RTMP──→ 声网服务端（流地址/频道管理）     │
│  └─────────────┘                                            │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      主播端（H5）                           │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  主播监看页                                          │    │
│  │  • 声网 SDK 拉流监看（与观众同一套拉流逻辑）         │    │
│  │  • 环信 Web SDK：登录 → 加入聊天室 → 收发弹幕        │    │
│  │  • 弹幕携带 ext 字段（头像/昵称）上屏展示            │    │
│  │  • 监听全员禁言事件，更新输入框 UI 状态              │    │
│  └─────────────────────────────────────────────────────┘    │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  助播/导播业务平台（Web 后台）                       │    │
│  │  • 调用环信 REST API 发送卡片/红包/优惠券/系统公告   │    │
│  │  • 高优先级消息 + 服务端重试 + 客户端去重            │    │
│  │  • 调用禁言接口控制直播间发言状态                    │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                     观众端                                  │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  H5 观众页                                           │    │
│  │  • 声网 agora-fls-sdk 拉流                           │    │
│  │  • 环信 Web SDK：登录 → 加入聊天室 → 收发弹幕        │    │
│  │  • 本地敏感词库拦截（发送前过滤）                    │    │
│  │  • 解析消息 ext 字段展示发送者头像/昵称              │    │
│  │  • 接收服务端下发信令调整发送频次限制                │    │
│  │  • 监听全员禁言事件，禁用/启用输入框                 │    │
│  └─────────────────────────────────────────────────────┘    │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  小程序 / UniApp                                     │    │
│  │  • web-view 加载 H5 观众页                           │    │
│  │  • 登录态通过 URL Query 透传                         │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      服务端                                 │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  业务服务                                            │    │
│  │  • 用户/房间/订单/敏感词库管理                       │    │
│  │  • 房间信息查询接口（在线人数、热力值、公告、禁言状态）│   │
│  │  • 调用环信 REST API：创建聊天室、发送消息、禁言     │    │
│  │  • 调用环信主动文本审核 API（运营内容预审）          │    │
│  └─────────────────────────────────────────────────────┘    │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  环信 REST 网关                                      │    │
│  │  • Java：Server SDK 2.0                              │    │
│  │  • Go/Node.js：自封装 HTTP Client                    │    │
│  └─────────────────────────────────────────────────────┘    │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  消息队列（MQ）                                      │    │
│  │  • 接收环信 Webhook 回调，异步削峰                   │    │
│  │  • 礼物记账、热力值计算、敏感词命中上报              │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 核心数据流

1. **主播开播**：业务服务创建直播 → 调用环信 REST API 创建聊天室（预设最大人数）→ 返回 chatroomId → 主播 H5 登录环信并加入聊天室 → OBS 独立推流（与环信无关）。
2. **观众进房**：小程序/UniApp WebView 加载观众 H5 → H5 调用业务接口获取房间信息（chatroomId、拉流地址、主播信息、公告、在线人数、发送频次限制、全员禁言状态）→ 登录环信加入聊天室 → 启动声网拉流。
3. **互动消息**：
   - 普通弹幕：前端 Web SDK 直接发送，经本地敏感词拦截后投递，消息体 `ext` 字段携带发送者头像与昵称。
   - 系统级卡片/红包/优惠券：由**助播/导播业务平台**调用环信 REST API 发送自定义消息，标记高优先级，服务端重试，客户端去重。
   - 热力值/频次信令：服务端通过自定义消息主动推送，前端接收后刷新 UI 或调整发送频率。
   - 全员禁言：服务端调用环信 REST API 开启/关闭全员禁言，客户端通过事件监听更新 UI，大人数场景下通过信令聊天室多次广播确保感知。

---

## 三、前端技术方案

### 3.1 主播端（H5）

#### 3.1.1 职责定位

- **不负责推流**：推流由 OBS 等第三方软件通过 RTMP 完成，主播 H5 仅做**实时监看**与**弹幕互动**。
- **互动职责**：加入环信聊天室，收发文本/自定义消息；接收助播端下发的红包、优惠券、卡片消息并渲染；监听全员禁言事件控制输入框状态。

#### 3.1.2 环信 Web SDK（v5）集成

初始化时需要注册 `ChatManager` 和 `ChatRoomManager`，否则对应的管理器不会挂载到 client 上：

```javascript
import { ChatClient, ChatManager, ChatRoomManager } from 'easemob-websdk';

const client = ChatClient.init({
  appKey: '<Your app key>',
  managers: [ChatManager, ChatRoomManager],
});
```

| 功能 | SDK API / 方法 | 职责说明 |
|------|----------------|----------|
| 登录 | `client.login({ userId, token })` | 使用服务端下发的环信 User Token |
| 加入聊天室 | `client.chatRoomManager.joinChatRoom({ chatRoomId, ext, leaveOtherRooms })` | 加入服务端返回的 chatroomId，可携带扩展信息，`leaveOtherRooms` 控制是否退出其他聊天室 |
| 发送文本弹幕 | `client.chatManager.createTextMessage({ conversationId, conversationType: 'chatRoom', content, ext })` + `client.chatManager.sendMessage(message)` | 主播与观众公聊，ext 携带头像昵称 |
| 发送自定义消息 | `client.chatManager.createCustomMessage({ conversationId, conversationType: 'chatRoom', event, params, ext, priority })` + `client.chatManager.sendMessage(message)` | 礼物、点赞等结构化数据；`priority: 'high'` 可设置消息优先级 |
| 接收消息 | `client.chatManager.addEventHandler('live-message', { onMessage })` | 按 `message.type` 分发，渲染弹幕、展示卡片，解析 ext 取头像昵称 |
| 监听聊天室事件 | `client.chatRoomManager.addEventHandler('live-chatroom', { onAllMemberMuteStateChanged, onMuteListAdded, ... })` | 监听全员禁言、成员禁言、成员变化等事件 |
| 退出聊天室 | `client.chatRoomManager.getChatRoom(chatRoomId).leaveChatRoom()` | 下播/离开房间时退出 |
| 断开连接 | `client.logout()` | 下播时断开环信连接 |

> **高人数场景注意**：不依赖 `onMembersJoined` / `onMembersExited` 做在线人数统计。在线人数、热力值由**服务端通过自定义消息主动推送**更新，前端接收后刷新 UI。

#### 3.1.3 开播/停播时序

- **开播**：请求业务接口创建直播 → 拿到 chatroomId → 登录环信 → 加入聊天室 → 业务接口返回声网拉流地址用于监看 → OBS 推流（独立进行）。
- **停播**：通知业务服务 → 退出聊天室 → 断开环信连接。

---

### 3.2 弹幕头像与昵称展示方案

私域直播场景中，用户头像与昵称属于业务系统数据，不建议通过环信用户属性接口频繁查询，而是**在发送消息时通过 `ext` 扩展字段携带**，接收方解析后直接展示。

#### 3.2.1 数据流设计

```text
用户登录业务系统 ──→ 业务接口返回用户信息（userId, nickname, avatarUrl）
                            │
                            ▼
                    前端本地缓存（内存 / localStorage）
                            │
                            ▼
                    发送弹幕时注入 ext 字段 ──→ 环信聊天室广播
                            │
                            ▼
                    接收方解析 msg.ext ──→ 上屏展示头像+昵称
```

#### 3.2.2 发送消息时携带 ext（前端）

在调用环信 Web SDK（v5）发送文本或自定义消息时，通过 `ext` 字段携带发送者业务信息：

```javascript
// 发送文本弹幕示例
const message = client.chatManager.createTextMessage({
  conversationId: chatroomId,
  conversationType: 'chatRoom',
  content: '主播好棒！',
  ext: {
    // 业务用户信息（必传）
    bizUserId: 'biz_001',
    nickname: '张三',
    avatarUrl: 'https://your-cdn.com/avatar/001.png',
    // 可选：用户等级、角色标识
    level: 5,
    role: 'audience' // audience / anchor / assistant
  }
});

try {
  await client.chatManager.sendMessage(message);
} catch (error) {
  // 被禁言、触发限流等发送失败场景统一通过异常处理
}
```

> Web SDK 支持在创建消息时传入 `ext` 字段，用于添加自定义扩展属性，适用于需要携带发送者头像、昵称等更复杂的消息传递场景。

#### 3.2.3 接收消息时解析 ext（前端）

v5 中所有类型的消息统一通过 `onMessage` 回调接收，再按 `message.type` 分发：

```javascript
client.chatManager.addEventHandler('live-message', {
  onMessage: (message) => {
    if (message.conversationType !== 'chatRoom') return;

    const { from, ext } = message;
    const { nickname, avatarUrl, bizUserId, level, role } = ext || {};

    if (message.type === 'text') {
      // 上屏渲染弹幕
      renderDanmaku({
        userId: bizUserId || from,  // 优先用业务 ID
        nickname: nickname || '匿名用户',
        avatar: avatarUrl || '/default-avatar.png',
        level,
        role,
        text: message.body.content,
        timestamp: message.timestamp
      });
    } else if (message.type === 'custom') {
      // 系统消息（红包/卡片）同样解析 ext 展示发送者信息
      if (message.body.event === 'redpacket') {
        renderRedPacket({ ...message.body.params, sender: ext?.nickname });
      }
    }
  }
});
```

#### 3.2.4 最佳实践与注意事项

| 事项 | 建议 |
|------|------|
| **ext 字段大小限制** | 环信聊天室消息的请求体与扩展字段的总长度不能超过 5 KB（含 body、ext 等），建议头像使用 CDN 短链接，避免 ext 过大。 |
| **数据一致性** | 若用户修改昵称/头像，业务系统需通过自定义消息（如 `customEvent: user_profile_update`）广播变更，或观众端定期刷新业务接口更新本地缓存。 |
| **降级处理** | 若接收到的消息 ext 为空（如早期历史消息），降级展示环信 username 前四位 + 默认头像。 |
| **安全考虑** | ext 中的头像 URL 建议做域名签名校验，防止 XSS 注入；昵称需经过 HTML 转义后渲染。 |

---

### 3.3 助播/导播业务平台（Web 后台）

#### 3.3.1 职责定位

- 面向运营人员，通过调用**环信 REST API** 向直播间发送重要业务消息（红包、优惠券、卡片、系统公告）。
- 通过管理后台控制直播间全员禁言状态，应对突发舆情或活动控场需求。

#### 3.3.2 消息发送策略（重要消息保障）

| 策略 | 说明 |
|------|------|
| **高优先级标记** | 调用环信发送聊天室消息接口时，设置 `chatroom_msg_level: "high"`，确保消息并发量大的情况下优先保留。 |
| **服务端重试** | 若调用 REST API 返回非 200 或网络超时，业务平台进行 3 次指数退避重试。 |
| **客户端去重** | 所有服务端发送的自定义消息携带业务唯一 `msgId`，客户端根据 `msgId` 做幂等去重，避免重复渲染。 |
| **广播能力（可选）** | 如需向所有活跃聊天室同步发送公告，可调用环信**聊天室全局广播消息**接口 `POST /messages/chatrooms/broadcast`。该功能需将 IM 服务升级至**旗舰版套餐**；限频为 1 秒 1 次、每分钟 10 次（不支持上调），每天 100 次（支持上调）。 |

---

### 3.4 观众端（H5 / WebView 内嵌页）

#### 3.4.1 职责定位

- 通过声网 agora-fls-sdk 拉流播放。
- 通过环信 Web SDK 加入聊天室，收发弹幕、接收系统消息。
- 监听全员禁言事件，实时更新输入框可输入状态。

#### 3.4.2 声网拉流（简要）

- 观众 H5 集成声网 `agora-fls-sdk`（npm 包），配置为观众角色（audience），加入与主播同一频道，订阅远端流并播放。
- **具体推/拉流细节、码率配置、弱网策略等请参阅声网官方「融合 CDN 直播」文档**，本方案不做展开。

#### 3.4.3 环信 Web SDK 集成（观众互动）

与主播端共用同一套 Web SDK 逻辑，差异点：

- **角色**：仅加入聊天室，不创建。
- **消息**：主要接收消息，发送文本弹幕、点赞等轻量消息。
- **权限**：普通成员，需处理被禁言、被移出等事件。

#### 3.4.4 小程序 / UniApp WebView 容器

| 事项 | 技术要点 |
|------|----------|
| WebView 加载 | `<web-view src="https://your-domain.com/audience?roomId=xxx&token=xxx">` |
| 登录态透传 | URL Query 透传业务 Token，H5 页内换取环信登录凭据 |
| 域名白名单 | 需在微信公众平台/UniApp 配置业务域名、声网/环信相关域名 |
| 限制说明 | iOS WebView 注意 WKWebView 内存限制；微信 WebView 音频自动播放需用户交互触发 |

---

## 四、服务端技术方案

### 4.1 用户体系与环信打通

#### 4.1.1 环信用户注册

业务系统注册用户后，需同步在环信创建对应用户。

| 接口 | 说明 |
|------|------|
| **RESTful API** | `POST https://{host}/{org_name}/{app_name}/users` |
| **Java Server SDK 2.0** | 用户创建相关 API，详见官方 Server SDK 文档 |
| **Go/Node.js** | 自行封装上述 REST 接口，建议统一封装为内部 `EasemobClient` |

> 环信官方仅提供 **Java 版 Server SDK 2.0**，其他语言无官方 SDK，需基于 RESTful API 自行封装 HTTP Client。

#### 4.1.2 Token 管理

| Token 类型 | 用途 | 获取方式 |
|------------|------|----------|
| **App Token** | 服务端调用环信 REST API 鉴权 | `POST /{org}/{app}/token`，`grant_type: client_credentials`，传入 `client_id` / `client_secret`，可用 `ttl` 指定有效期 |
| **User Token** | 前端 Web SDK 登录环信 | 方式一：`POST /{org}/{app}/token`，`grant_type: inherit`，传入 `username`，`autoCreateUser` 控制用户不存在时是否自动创建，`ttl` 指定有效期（默认 60 天）；方式二：App Server 基于 AppKey、ClientSecret、userId 本地生成动态 Token（`dt-` 前缀），有效期自行设置 |

**最佳实践**：App Token 在服务端缓存并在过期前刷新，有效期由控制台或 `ttl` 决定；User Token 由服务端生成后按业务登录会话下发，有效期建议不要设置过长。两种 User Token 均通过 App Server 下发，避免在客户端暴露 `client_secret`。

---

### 4.2 直播房间与聊天室管理

#### 4.2.1 创建直播（服务端职责）

**创建直播必须由服务端完成**，流程如下：

1. 业务服务校验主播权限。
2. 调用环信 REST API **创建聊天室**，预设最大人数（需提前评估直播间峰值人数）。
3. 保存 chatroomId 与业务房间 ID 的映射关系。
4. 返回给主播端：chatroomId、声网拉流/监看地址。

| 接口 | 说明 |
|------|------|
| **创建聊天室** | `POST https://{host}/{org_name}/{app_name}/chatrooms` |
| **请求体关键字段** | `name`（≤128 字符）、`description`（≤512 字符）、`maxusers`、`owner`（主播环信 ID）、`custom`（聊天室扩展信息，≤8 KB） |
| **maxusers 取值** | 取值范围 [1, 10,000]，默认 1,000；预期峰值超过 10,000 人需联系环信商务 |
| **自定义聊天室 ID** | 该 API 支持传入 `roomid` 参数使业务房间 ID 与环信聊天室 ID 保持一致；需联系环信商务开通，`roomid` 最多 64 个字符，仅支持小写字母 a-z 和数字 0-9 |

#### 4.2.2 开播状态通知

- **方式一（推荐）**：业务服务维护开播状态，观众端通过业务接口 `GET /api/live/room/:id` 拉取。
- **方式二**：通过环信**聊天室全局广播消息**接口向所有活跃聊天室发送开播通知（限频高，仅适合平台级公告）。

#### 4.2.3 房间信息查询（大人数场景）

- **禁止每个观众加入时都调用环信聊天室详情接口**（如 `GET /chatrooms/{chatroom_id}`），极易触发接口频率限制，且增加加入耗时。
- **方案**：房间基本信息（主播昵称、公告、在线人数、热力值、全员禁言状态）由**业务接口**提供，业务层自行维护缓存。

---

### 4.3 聊天室成员管理与禁言

#### 4.3.1 禁言能力总览

环信提供三层禁言能力，业务可按场景组合使用：

| 禁言层级 | RESTful API | 说明 | 文档链接 |
|----------|-------------|------|----------|
| **全员禁言** | `POST /{org}/{app}/chatrooms/{chatroom_id}/ban` | 一键全员禁言，仅白名单用户可发言（禁言列表成员除外）。不影响禁言列表。 | [chatroom_member_mute_all](https://doc.easemob.com/document/server-side/chatroom_member_mute_all.html) |
| **解除全员禁言** | `DELETE /{org}/{app}/chatrooms/{chatroom_id}/ban` | 一键取消全员禁言。 | [chatroom_member_unmute_all](https://doc.easemob.com/document/server-side/chatroom_member_unmute_all.html) |
| **成员禁言** | `POST /{org}/{app}/chatrooms/{chatroom_id}/mute` | 对单个/多个用户禁言，`mute_duration` 单位为毫秒（`-1` 永久）。一次最多 100 个。 | [chatroom_member_mute](https://doc.easemob.com/document/server-side/chatroom_member_mute.html) |
| **解除成员禁言** | `DELETE /{org}/{app}/chatrooms/{chatroom_id}/mute/{member}` | 一次最多解除 60 人。 | [chatroom_member_unmute](https://doc.easemob.com/document/server-side/chatroom_member_unmute.html) |
| **标签禁言** | `PUT /{org}/{app}/chatrooms/{chatroom_id}/tag/mute` | 按用户标签批量禁言，需联系环信商务开通。 | [chatroom_user_tag_mute](https://doc.easemob.com/document/server-side/chatroom_user_tag_mute.html) |

> 上述禁言接口的调用频率上限均为 100 次/秒/App Key。另外，通过 REST API 发送聊天室消息时，服务端**不校验发送方是否处于禁言状态**，因此助播/导播平台在全员禁言状态下仍可发送系统消息。

#### 4.3.2 全员禁言状态同步与 UI 感知

私域直播的常规状态下，直播间**默认不开启全局禁言**。当运营人员通过管理后台开启全员禁言时，需确保客户端能够及时感知并更新 UI。

**状态同步机制**：

| 环节 | 实现方式 | 说明 |
|------|----------|------|
| **初始状态获取** | 观众调用 `GET /api/live/room/:id` 时，业务接口返回 `isAllMuted` 字段（布尔值），标识当前直播间是否处于全员禁言状态。 | 进房时即知悉禁言状态，避免延迟。Web SDK 5.1.2+ 的聊天室详情也提供 `muteAllMembers` 字段，可作为辅助校验。 |
| **服务端开启禁言** | 管理后台调用 `POST /chatrooms/{chatroom_id}/ban`，环信服务端向聊天室所有成员（除操作者外）广播全员禁言状态变更事件。 | REST API 调用即生效。 |
| **客户端事件监听** | 前端通过 `chatRoomManager.addEventHandler` 监听 `onAllMemberMuteStateChanged` 事件（`event.isMuted`），更新输入框状态。 | 聊天室所有成员（除操作者外）会收到该事件。 |
| **大人数兜底广播** | 对于几万至十万人的超大直播间，单聊天室事件可能因网络抖动导致部分终端未收到。建议在**信令聊天室**（双聊天室架构中的信令室）内多次广播自定义消息 `customEvent: mute_all_notify`，确保全员感知。 | 多次广播提升到达率，信令室消息量低，不易丢包。 |
| **发送兜底** | 即使客户端未收到禁言事件，当用户尝试发送消息时，环信服务端会返回错误码（如被禁言相关错误），前端可据此弹出提示并禁用输入框。 | 最终一致性保障。 |

**Web SDK（v5）事件监听示例**（v4 中的 `muteAllMembers` / `unmuteAllMembers` 事件在 v5 中统一为 `onAllMemberMuteStateChanged`）：

```javascript
client.chatRoomManager.addEventHandler('live-chatroom', {
  // 全员禁言状态变更（聊天室所有成员除操作者外都会收到）
  onAllMemberMuteStateChanged: (event) => {
    setInputDisabled(event.isMuted);
    showToast(event.isMuted ? '直播间已开启全员禁言' : '全员禁言已解除，现在可以发言了');
  },
  // 当前用户被单独禁言
  onMuteListAdded: (event) => {
    if (event.mutes?.includes(currentUserId)) {
      setInputDisabled(true);
      showToast('你已被禁言');
    }
  },
  // 当前用户被解除禁言
  onMuteListRemoved: (event) => {
    if (event.mutes?.includes(currentUserId)) {
      setInputDisabled(false);
      showToast('你的禁言已解除');
    }
  }
});
```

**业务接口返回示例（含禁言状态）**：

```json
{
  "chatroomId": "123456789",
  "pullUrl": "https://...",
  "anchorInfo": {},
  "isAllMuted": true,
  "muteReason": "活动控场",
  "rateLimit": {
    "sendIntervalMs": 2000,
    "maxMsgPerMinute": 30
  }
}
```

**大人数场景信令广播兜底**：

在双聊天室架构中，信令聊天室（Chatroom B）专门用于接收服务端信令。当开启全员禁言时，服务端除调用环信 REST API 外，额外向信令室发送 3 次 `customEvent: mute_all_notify` 消息（间隔 2 秒），确保大人数场景下终端用户高概率收到：

```json
{
  "from": "system",
  "to": ["signal_room_id"],
  "type": "chatroom",
  "chatroom_msg_level": "high",
  "body": {
    "type": "custom",
    "customEvent": "mute_all_notify",
    "customExts": {
      "isMuted": "true",
      "timestamp": "1716700000",
      "seqId": "mute_001"
    }
  }
}
```

> 注意：`customExts` 的类型为 `Map<String, String>`，最多 16 个元素，数值型内容请转为字符串传输。

---

### 4.4 消息服务

#### 4.4.1 自定义消息协议设计（业务层统一）

| customEvent | 含义 | customExts 示例 | 优先级建议 |
|-------------|------|-----------------|------------|
| `gift` | 礼物 | `{ giftId: "rose", count: "1", sender: "biz_001" }` | high |
| `redpacket` | 红包 | `{ redpacketId: "rp_001", amount: "100", sender: "anchor001" }` | high |
| `coupon` | 优惠券 | `{ couponId: "cp_001", type: "cash", sender: "anchor001" }` | high |
| `card` | 卡片推送 | `{ cardType: "goods", url: "https://...", title: "..." }` | high |
| `like` | 点赞 | `{ count: "1" }` | normal |
| `heat` | 热力值更新 | `{ onlineCount: "30000", heatScore: "890000" }` | normal |
| `system` | 系统通知 | `{ text: "..." }` | high |
| `live_status` | 直播状态 | `{ status: "started" }` | high |
| `rate_limit` | 发送频次调整 | `{ intervalMs: "2000", maxPerMinute: "30" }` | high |
| `mute_all_notify` | 全员禁言通知（兜底） | `{ isMuted: "true", seqId: "mute_001" }` | high |

#### 4.4.2 服务端发送消息 API

| 场景 | RESTful API | 关键参数 |
|------|-------------|----------|
| 向聊天室发文本/自定义消息 | `POST /{org}/{app}/messages/chatrooms` | `to`: [chatroomId]，`type`: `txt` / `custom` 等，`chatroom_msg_level`: `high` |
| 向聊天室发送定向消息 | `POST /{org}/{app}/messages/chatrooms/users` | 单次只能向一个聊天室的 20 个用户发送 |
| 聊天室全局广播 | `POST /{org}/{app}/messages/chatrooms/broadcast` | 向所有活跃聊天室广播，需旗舰版套餐 |

> 环信聊天室消息支持三级优先级：`high`（高）、`normal`（普通，默认）、`low`（低）。对于单个聊天室，每秒发送的消息数量默认超过 20 条时会触发丢弃逻辑，优先丢弃低优先级消息，确保高优先级消息（如红包、卡片）优先送达；但并发量过大时高优先级消息也可能被丢弃，该功能不保证必达。

**REST 请求体示例（高优先级自定义消息）**：

```json
{
  "from": "system",
  "to": ["123456789"],
  "type": "chatroom",
  "chatroom_msg_level": "high",
  "body": {
    "type": "custom",
    "customEvent": "redpacket",
    "customExts": {
      "redpacketId": "rp_001",
      "sender": "anchor001",
      "amount": "100"
    }
  }
}
```

**调用频率上限**（发送聊天室消息接口）：

| 限制 | 说明 | 是否可调 |
|------|------|----------|
| 100 次/秒 | 每秒限调 100 次，超限报 429 | 可调；与条数限制等比例联动 |
| 100 条/秒 | 每秒限发 100 条消息 | 可调；与次数限制等比例联动 |
| 10 个聊天室/次 | 每次调用最多向 10 个聊天室发消息 | 不可调 |

#### 4.4.3 消息回调与 Webhook（MQ 削峰）

环信提供**发送后回调**，在消息发送完成后以 HTTP POST 形式通知业务服务器。

| 建议 | 说明 |
|------|------|
| **回调接入** | 在环信控制台配置回调 URL，接收 `chatroom_message`（聊天室消息）、`user_join_chatroom`（用户进入）、`user_leave_chatroom`（用户离开）等事件。 |
| **MQ 削峰** | 环信回调相对实时，大人数直播间消息并发极高。业务服务端**必须在回调入口前部署 MQ（如 Kafka/RabbitMQ）做异步削峰**，避免直接冲击业务数据库或核心服务。 |
| **业务记账** | 礼物、红包等消息通过回调异步完成扣款、积分计算，不要阻塞环信回调响应（需返回 HTTP 200）。 |

---

### 4.5 大人数聊天室架构建议

| 规模 | 架构方案 | 说明 |
|------|----------|------|
| **≤ 5,000 人** | 单聊天室架构 | 一个环信聊天室承载所有互动与信令，无需拆分。 |
| **≥ 10,000 人** | **双聊天室架构（建议）** | 聊天室 A（互动室）：仅主播、助播、部分高等级用户可发言，用于弹幕互动。<br>聊天室 B（信令室）：全员加入，但**观众端在此聊天室不开放发言权限**，仅接收服务端推送的信令消息（热力值、红包、卡片、直播状态、全员禁言通知）。<br>前端同时加入两个聊天室，根据消息类型分流处理。 |

> 双聊天室架构是业务层设计，利用环信一个用户可同时加入多个聊天室的能力，将高频低价值互动与低频高价值信令分离，降低单聊天室消息风暴风险。该架构的专门方案与设计对比详见 [单直播间多聊天室直播方案](/solutions/livestream-multi-chatroom/)。

---

### 4.6 动态下发发送频次控制

为防止大人数直播间弹幕刷屏导致消息风暴，业务系统需具备**动态调整客户端发送频率**的能力。

#### 4.6.1 设计思路

服务端根据直播间当前人数、活动热度、运营策略等因素，动态计算每个客户端的发送间隔，并通过以下两种途径下发：

| 途径 | 实现方式 | 适用场景 |
|------|----------|----------|
| **途径一：业务接口静态配置** | 观众调用 `GET /api/live/room/:id` 时，服务端在返回体中携带 `sendIntervalMs`（最小发送间隔，单位毫秒）和 `maxMsgPerMinute`（每分钟最大条数）。 | 进房前一次性获取，适合基础限速。 |
| **途径二：信令动态调整** | 服务端通过环信自定义消息（`customEvent: rate_limit`）向聊天室广播新的频次限制，客户端实时调整。 | 直播中动态调控，如活动高峰期收紧、低峰期放宽。 |

#### 4.6.2 业务接口返回示例

```json
{
  "chatroomId": "123456789",
  "pullUrl": "https://...",
  "anchorInfo": {},
  "isAllMuted": false,
  "rateLimit": {
    "sendIntervalMs": 2000,
    "maxMsgPerMinute": 30,
    "maxCustomPerMinute": 10,
    "cooldownSeconds": 5
  }
}
```

#### 4.6.3 信令动态调整示例

服务端在直播过程中，根据并发情况发送频次调整信令：

```json
{
  "from": "system",
  "to": ["123456789"],
  "type": "chatroom",
  "chatroom_msg_level": "high",
  "body": {
    "type": "custom",
    "customEvent": "rate_limit",
    "customExts": {
      "sendIntervalMs": "3000",
      "maxMsgPerMinute": "20",
      "reason": "high_concurrency",
      "effectiveTime": "1716700000"
    }
  }
}
```

#### 4.6.4 客户端限流实现

```javascript
class RateLimiter {
  constructor(initialInterval = 2000) {
    this.minInterval = initialInterval;
    this.lastSendTime = 0;
    this.msgCountThisMinute = 0;
    this.minuteWindow = 60 * 1000;
  }

  // 接收服务端信令更新
  updateLimit({ sendIntervalMs, maxMsgPerMinute }) {
    this.minInterval = sendIntervalMs;
    this.maxPerMinute = maxMsgPerMinute;
  }

  canSend() {
    const now = Date.now();
    if (now - this.lastSendTime < this.minInterval) return false;
    if (this.msgCountThisMinute >= this.maxPerMinute) return false;
    return true;
  }

  recordSend() {
    this.lastSendTime = Date.now();
    this.msgCountThisMinute++;
    setTimeout(() => this.msgCountThisMinute--, this.minuteWindow);
  }
}

// 使用
const limiter = new RateLimiter();

// 收到服务端 rate_limit 信令后更新
client.chatManager.addEventHandler('live-signal', {
  onMessage: (message) => {
    if (message.type === 'custom' && message.body.event === 'rate_limit') {
      limiter.updateLimit({
        sendIntervalMs: Number(message.body.params.sendIntervalMs),
        maxMsgPerMinute: Number(message.body.params.maxMsgPerMinute)
      });
    }
  }
});

// 发送前检查
async function sendDanmaku(text) {
  if (!limiter.canSend()) {
    toast('发送太频繁，请稍后再试');
    return;
  }
  const message = client.chatManager.createTextMessage({
    conversationId: chatroomId,
    conversationType: 'chatRoom',
    content: text,
    ext: currentUserExt
  });
  await client.chatManager.sendMessage(message);
  limiter.recordSend();
}
```

---

## 五、文本内容审核方案

直播场景中，弹幕、公聊、评论等内容需进行合规审核。提供**两条技术路线**，可按业务阶段组合使用。

### 5.1 方案一：业务服务端自建敏感词库 + 客户端本地拦截

适用于需要**自定义审核规则**、**降低服务端审核成本**、或**对延迟极度敏感**的场景。

#### 5.1.1 架构设计

```text
业务服务端维护敏感词库 ──→ 客户端启动/定时拉取 ──→ 本地 DFA/AC 自动机匹配 ──→ 发送前拦截
```

#### 5.1.2 服务端职责

| 功能 | 实现方式 | 说明 |
|------|----------|------|
| **敏感词库管理** | 业务数据库维护敏感词表，支持分类（政治、广告、色情、辱骂等）与等级（拦截/替换/警告）。 | 词库按业务场景定制，支持拼音、谐音、形近字变体。 |
| **词库下发接口** | `GET /api/antispam/dictionary` | 返回当前全量敏感词列表或增量版本号（ETag/Last-Modified），客户端缓存本地。 |
| **命中上报接口** | `POST /api/antispam/report` | 客户端本地拦截后，异步上报命中记录（用户、原始内容、命中词、时间），用于运营分析与词库迭代。 |

#### 5.1.3 客户端职责

| 环节 | 实现方式 | 说明 |
|------|----------|------|
| **词库获取** | H5 启动时调用业务接口拉取敏感词库，存入 `localStorage` / `IndexedDB`，按版本号增量更新。 | 避免每次启动全量拉取，减少网络开销。 |
| **本地匹配** | 使用 DFA（Deterministic Finite Automaton）或 Aho-Corasick 算法在前端做毫秒级匹配。 | 开源库如 `ahocorasick`（JavaScript）可直接集成。 |
| **发送前拦截** | 用户点击发送弹幕前，先过本地敏感词过滤器。 | 命中后直接拦截并提示用户，**不上报环信**，减少无效消息发送与审核成本。 |
| **兜底策略** | 若本地词库未加载完成（首次进入），可降级为允许发送，但标记为"待审核"，由服务端异步二次审核。 | 避免阻塞用户体验。 |

#### 5.1.4 优缺点

| 优点 | 缺点 |
|------|------|
| 零网络延迟，用户体验好 | 词库体积大时增加前端包体/内存 |
| 减少无效消息到达环信服务端 | 需自行维护词库变体（谐音、拆字、拼音） |
| 自定义规则灵活，不受第三方限制 | 无法拦截图片、音频、复杂语义 |

---

### 5.2 方案二：环信内容审核服务

适用于希望**开箱即用**、**减少自研成本**、或需要**图片/音频联合审核**的场景。

环信提供两类文本审核能力：

#### 5.2.1 文本审核服务（开箱即用）

| 项 | 说明 |
|----|------|
| **开通方式** | 在环信控制台 → 应用管理 → 功能配置 → 开通**内容审核服务**，配置文本审核规则。 |
| **审核对象** | 即时通讯 IM 中发送的**文本类型消息**（单聊、群聊、聊天室）。 |
| **审核规则** | 在控制台配置审核场景（涉政、暴恐、违禁、色情、辱骂、广告等）、审核强度（宽松/正常/严格）、处置动作（放行/替换/拦截/仅记录）。 |
| **处置方式** | 命中后环信服务端自动拦截或替换敏感词，被拦截的消息不会投递给接收方。 |
| **适用场景** | 聊天室弹幕、用户昵称、个人签名等实时文本内容。 |

#### 5.2.2 主动文本审核 REST API

| 项 | 说明 |
|----|------|
| **开通方式** | 在环信控制台开通文本审核服务，并**联系环信商务**开通该 API 的使用权限（开通后控制台会单独创建一条审核规则，请勿删除并需保持开启）。 |
| **接口** | `POST https://{host}/{org_name}/{app_name}/moderation/txt/check` |
| **请求体** | `{ "content": "待审核文本" }` |
| **审核对象** | 业务服务器传入的**任意文本内容**（不限于 IM 消息，如商品标题、直播公告、用户资料）。 |
| **返回结果** | `type`：`PASS` / `REVIEWED`（疑似）/ `REJECT`（拒绝）/ `UNKNOWN`；附 `riskType`（风险类型）、`riskLabel`（风险标签）、`sensitiveWords`（命中敏感词）等。 |
| **调用频率** | 默认 100 次/秒/App Key，支持叠加包扩容（单个叠加包 50 次/秒）。 |
| **适用场景** | 助播/导播平台在发送系统消息前预审；服务端对用户资料、房间公告做批量合规检查。 |

#### 5.2.3 环信审核与业务层的配合建议

| 场景 | 建议方案 |
|------|----------|
| 观众实时弹幕 | 优先启用**环信文本审核服务**（控制台配置），自动拦截违规弹幕，零客户端改动。 |
| 主播/助播发送的系统消息 | 在业务服务端调用**主动文本审核 API** 预审，确保红包文案、卡片标题合规后再调用环信发送消息接口。 |
| 用户昵称、个性签名修改 | 调用**主动文本审核 API** 在服务端做修改前校验。 |

---

### 5.3 推荐组合策略

| 层级 | 方案 | 职责 | 时机 |
|------|------|------|------|
| **第一层：客户端本地拦截** | 业务自建敏感词库 | 拦截明显违规词（涉政、辱骂、广告），零延迟提示用户。 | 用户点击发送前 |
| **第二层：环信文本审核服务** | 环信控制台配置 | 拦截本地词库未覆盖的变体、语义违规内容，自动过滤已发出的文本消息。 | 消息到达环信服务端时 |
| **第三层：主动文本审核 API** | 业务服务端调用 | 对助播发送的系统消息、房间公告、用户资料做强制预审。 | 业务操作执行前 |

> **关键原则**：本地拦截解决"明显违规 + 低延迟"问题；环信服务端审核解决"变体绕过 + 语义理解"问题；主动 API 解决"运营内容强制合规"问题。三层互补，不互相替代。

---

## 六、需与环信沟通开通的配置

以下能力默认未开启或存在默认限制，正式上线前需提前与环信商务/技术支持沟通开通或调整。

### 6.1 聊天室最大人数

| 项 | 说明 |
|----|------|
| **默认限制** | 创建聊天室时 `maxusers` 取值范围 [1, 10,000]，默认 1,000。 |
| **建议操作** | 预期峰值在 10,000 人以内时，创建聊天室时直接设置合适的 `maxusers` 即可；预期峰值超过 10,000 人时，提前与环信商务沟通扩容。 |
| **评估建议** | 单聊天室 5,000 人以下通常无需特殊调整；超过 10,000 人需明确沟通扩容。 |

### 6.2 聊天室漫游消息（历史消息）

| 项 | 说明 |
|----|------|
| **默认状态** | 环信默认支持单聊和群组聊天的消息漫游。**聊天室的历史消息漫游默认关闭**，需单独开通。 |
| **开通方式** | 联系环信商务开通聊天室消息漫游能力。 |
| **SDK 版本要求** | Web SDK v5 使用 `chatManager.getHistoryMessages` 拉取漫游消息；如业务仍使用 v4 SDK，请确认版本支持聊天室漫游。 |
| **使用场景** | 观众中途进入直播间后可拉取最近 N 条历史弹幕，保持上下文连续性；主播端可查看历史互动记录。 |
| **接口** | Web SDK：`client.chatManager.getHistoryMessages({ conversationId: chatroomId, conversationType: 'chatRoom', pageSize, cursor })`，分页拉取，每页建议 20 条、最大不超过 50 条。 |

> 历史消息在服务器上的存储时间与产品的套餐包相关。

### 6.3 聊天室下行频次与发送限频

| 项 | 说明 |
|----|------|
| **下行丢弃阈值** | 对于单个聊天室，每秒消息数量默认超过 20 条即触发丢弃逻辑，优先丢弃低优先级消息。 |
| **REST 发送限频** | 发送聊天室消息 REST API 限制 100 次/秒、100 条/秒（每次最多 10 个聊天室）。两个限制均可联系环信商务上调，且等比例联动。 |
| **最佳实践** | 大人数直播间优先通过消息优先级分级保障高优消息；如互动量确实超过下行阈值，联系环信商务评估上调。 |

### 6.4 聊天室全局广播（可选）

| 项 | 说明 |
|----|------|
| **默认状态** | 聊天室全局广播消息功能默认关闭。 |
| **开通方式** | 需将即时通讯 IM 服务升级至**旗舰版套餐**。 |
| **限频** | 1 秒 1 次、每分钟 10 次（不支持上调）；每天 100 次（支持上调）。 |
| **适用场景** | 平台级紧急公告、全站活动通知，向所有活跃聊天室同时推送。 |

### 6.5 聊天室标签禁言（可选）

| 项 | 说明 |
|----|------|
| **默认状态** | 按用户标签禁言功能默认关闭。 |
| **开通方式** | 联系环信商务开通。 |
| **适用场景** | 需要对特定标签用户（如"新注册用户"、"低等级用户"）批量禁言，而不影响其他用户发言。 |
| **接口** | `PUT /{org}/{app}/chatrooms/{chatroom_id}/tag/mute` |

---

## 七、上线前与上线后建议

### 7.1 调整 Web SDK 日志输出

环信 Web SDK 默认会将日志输出到浏览器控制台，长期运行或大人数场景下会增加前端内存开销，建议在**生产环境关闭**。

| 操作 | 代码 / 配置 |
|------|-------------|
| **调整日志级别** | `setLogLevel('WARN')` |
| **关闭控制台日志** | `setConsoleLogEnabled(false)`（Web SDK 5.1.2+） |
| **日志统一收集（可选）** | `client.addEventHandler('log-listener', { onLog: entry => applicationLogger.write(entry) })`，`onLog` 回调不受关闭控制台输出影响 |
| **建议时机** | 上线前在初始化后根据环境变量判断，生产环境关闭控制台输出，测试环境保留。 |

**注意事项**：

- 关闭控制台日志不影响 `onLog` 回调和日志上报（日志上报默认关闭，如有需要联系商务开通）。
- 若需要排查线上问题，可临时通过 URL 参数或本地缓存开启调试模式，而非全局打开。
- 小程序/UniApp WebView 内同样适用，需在 H5 页初始化环信 SDK 时统一配置。

### 7.2 大人数（3 万人）直播场景资源准备

若业务规划有**单场 3 万人及以上**的大人数直播，需提前与环信进行专项资源准备与保障：

| 事项 | 建议 |
|------|------|
| **提前沟通** | 至少提前 **1~2 周** 联系环信商务与技术支持，报备直播时间、预期峰值人数、消息并发量。 |
| **资源评估** | 环信侧需针对该场次做聊天室资源预分配、带宽评估、消息队列扩容。 |
| **压测验证** | 在正式直播前安排**全链路压测**，模拟 3 万并发用户加入、发送消息、接收广播，验证端到端稳定性。 |
| **专人跟踪** | 直播当天安排环信技术支持人员**实时盯盘**，监控聊天室消息投递成功率、延迟、丢包率。 |
| **应急预案** | 准备降级方案：如消息风暴时临时收紧发送频次、切换至全员禁言由助播单向推送、分流至双聊天室架构。 |
| **双聊天室架构** | 3 万人场景强烈建议采用**双聊天室架构**（互动室 + 信令室），避免单聊天室消息过载。 |

---

## 八、接口清单与职责矩阵

### 8.1 前端直接调用的环信 Web SDK API（v5）

| 功能 | 环信 Web SDK API | 调用方 |
|------|------------------|--------|
| 初始化 | `ChatClient.init({ appKey, managers: [ChatManager, ChatRoomManager] })` | 主播/观众 H5 |
| 登录 IM | `client.login({ userId, token })` | 主播/观众 H5 |
| 加入聊天室 | `client.chatRoomManager.joinChatRoom({ chatRoomId, ext, leaveOtherRooms })` | 主播/观众 H5 |
| 发送文本弹幕 | `client.chatManager.createTextMessage(...)` + `client.chatManager.sendMessage(message)` | 主播/观众 H5 |
| 发送自定义消息 | `client.chatManager.createCustomMessage(...)` + `client.chatManager.sendMessage(message)` | 主播/观众 H5 |
| 接收消息 | `client.chatManager.addEventHandler('id', { onMessage })` | 主播/观众 H5 |
| 监听聊天室事件 | `client.chatRoomManager.addEventHandler('id', { onAllMemberMuteStateChanged, onMuteListAdded, ... })` | 主播/观众 H5 |
| 退出聊天室 | `client.chatRoomManager.getChatRoom(chatRoomId).leaveChatRoom()` | 主播/观众 H5 |
| 获取历史消息 | `client.chatManager.getHistoryMessages({ conversationId, conversationType: 'chatRoom', pageSize, cursor })` | 观众 H5（需开通漫游） |
| 关闭控制台日志 | `setConsoleLogEnabled(false)`（5.1.2+） | 主播/观众 H5（生产环境） |

### 8.2 服务端必须封装的环信 REST API

| 功能 | RESTful API 路径 | 调用时机/说明 |
|------|------------------|-------------|
| 获取 App Token | `POST /{org}/{app}/token`（`grant_type: client_credentials`） | 服务端启动/定时刷新 |
| 获取 User Token | `POST /{org}/{app}/token`（`grant_type: inherit`，`autoCreateUser`，`ttl`） | 前端登录环信前，由服务端生成后下发 |
| 注册环信用户 | `POST /users` | 业务用户注册时同步 |
| 创建聊天室 | `POST /chatrooms`（`maxusers` 上限 10,000；自定义 ID 传 `roomid`，需商务开通） | 主播开播时，由服务端调用 |
| 删除聊天室 | `DELETE /chatrooms/{chatroom_id}` | 停播后清理 |
| 发送聊天室消息 | `POST /messages/chatrooms` | 助播/导播平台发卡片/红包/优惠券 |
| **全员禁言** | `POST /chatrooms/{chatroom_id}/ban` | 管理后台开启全员禁言 |
| **解除全员禁言** | `DELETE /chatrooms/{chatroom_id}/ban` | 管理后台解除全员禁言 |
| **成员禁言** | `POST /chatrooms/{chatroom_id}/mute` | 管理后台对单个/多个用户禁言（一次最多 100 人） |
| **解除成员禁言** | `DELETE /chatrooms/{chatroom_id}/mute/{member}` | 管理后台解除单个/多个用户禁言（一次最多 60 人） |
| **标签禁言** | `PUT /chatrooms/{chatroom_id}/tag/mute` | 按标签批量禁言（需商务开通） |
| 聊天室全局广播 | `POST /messages/chatrooms/broadcast` | 平台级公告（需旗舰版套餐） |
| **主动文本审核** | `POST /moderation/txt/check` | 助播消息预审、用户资料校验（控制台开通 + 商务开通） |

### 8.3 业务系统自有 API（供前端调用）

| 接口 | 说明 |
|------|------|
| `POST /api/live/create` | 主播开播，服务端创建环信聊天室，返回 chatroomId + 声网配置 |
| `POST /api/live/end` | 主播停播，服务端回收资源 |
| `GET /api/live/room/:id` | 观众进房前拉取：chatroomId、拉流地址、主播信息、公告、在线人数、全员禁言状态、发送频次限制（业务层维护） |
| `POST /api/auth/easemob-token` | 获取环信 User Token，前端登录环信前调用 |
| `POST /api/gift/send` | 礼物/红包业务接口，扣款后由服务端调用环信 API 发高优先级自定义消息 |
| `GET /api/antispam/dictionary` | 获取敏感词库，客户端本地拦截用 |

---

## 九、核心时序图

### 9.1 主播开播时序

```text
┌─────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
│ 主播 H5 │     │ 业务 API │     │ 环信 REST│     │ 声网服务 │     │ OBS 推流 │
└────┬────┘     └────┬─────┘     └────┬─────┘     └────┬─────┘     └────┬─────┘
     │               │                │                │                │
     │ POST /api/live/create         │                │                │
     │──────────────>│                │                │                │
     │               │ POST /chatrooms│                │                │
     │               │───────────────>│                │                │
     │               │ chatroom_id    │                │                │
     │               │<───────────────│                │                │
     │               │ 获取拉流地址   │                │                │
     │               │───────────────────────────────>│                │
     │ {chatroomId, pullUrl, rateLimit, isAllMuted}    │                │
     │<──────────────│                │                │                │
     │               │                │                │                │
     │ POST /api/auth/easemob-token    │                │                │
     │──────────────>│                │                │                │
     │ user_token    │                │                │                │
     │<──────────────│                │                │                │
     │               │                │                │                │
     │ client.login({ userId, token })                 │                │
     │───────────────────────────────────────────────>│                │
     │ 登录成功        │                │                │                │
     │<───────────────────────────────────────────────│                │
     │               │                │                │                │
     │ joinChatRoom({ chatRoomId })                    │                │
     │───────────────────────────────────────────────>│                │
     │               │                │                │                │
     │               │                │                │   RTMP 推流    │
     │               │                │                │<───────────────│
     │ 声网 SDK 拉流监看              │                │                │
     │────────────────────────────────────────────────>│                │
```

### 9.2 观众进房时序

```text
┌─────────────┐     ┌─────────┐     ┌──────────┐     ┌────────────┐     ┌──────────┐
│ 小程序/UniApp│     │ 观众 H5 │     │ 业务 API │     │ 环信 Web SDK│     │ 声网 SDK │
└──────┬──────┘     └────┬────┘     └────┬─────┘     └─────┬──────┘     └────┬──────┘
       │                 │               │                 │                 │
       │ web-view 加载   │               │                 │                 │
       │────────────────>│               │                 │                 │
       │                 │ GET /api/live/room/:id          │                 │
       │                 │──────────────>│                 │                 │
       │                 │ {chatroomId, pullUrl, heat, isAllMuted, rateLimit}   │
       │                 │<──────────────│                 │                 │
       │                 │               │                 │                 │
       │                 │ GET /api/antispam/dictionary    │                 │
       │                 │──────────────>│                 │                 │
       │                 │ 敏感词库       │                 │                 │
       │                 │<──────────────│                 │                 │
       │                 │               │                 │                 │
       │                 │ POST /api/auth/easemob-token    │                 │
       │                 │──────────────>│                 │                 │
       │                 │ user_token    │                 │                 │
       │                 │<──────────────│                 │                 │
       │                 │               │                 │                 │
       │                 │ client.login({ userId, token }) │                 │
       │                 │───────────────────────────────>│                 │
       │                 │ 登录成功       │                 │                 │
       │                 │<───────────────────────────────│                 │
       │                 │               │                 │                 │
       │                 │ joinChatRoom({ chatRoomId })   │                 │
       │                 │───────────────────────────────>│                 │
       │                 │               │                 │                 │
       │                 │ agora-fls-sdk 拉流              │                 │
       │                 │─────────────────────────────────────────────────>│
```

### 9.3 助播发高优先级消息时序

```text
┌─────────────┐     ┌──────────┐     ┌──────────┐     ┌─────┐     ┌─────────────┐
│ 助播/导播平台│     │ 业务服务 │     │ 环信 REST│     │ MQ  │     │ 观众/主播 H5│
└──────┬──────┘     └────┬─────┘     └────┬─────┘     └─┬───┘     └──────┬──────┘
       │                 │                │             │                │
       │ 发送红包/卡片    │                │             │                │
       │────────────────>│                │             │                │
       │                 │ 生成 msgId     │             │                │
       │                 │──────┐         │             │                │
       │                 │      │         │             │                │
       │                 │<─────┘         │             │                │
       │                 │                │             │                │
       │                 │ [可选] POST /moderation/txt/check             │
       │                 │─────────────────────────────>│                │
       │                 │ 审核通过       │             │                │
       │                 │<─────────────────────────────│                │
       │                 │                │             │                │
       │                 │ POST /messages/chatrooms (high)                │
       │                 │───────────────>│             │                │
       │                 │ 200 OK / 失败  │             │                │
       │                 │<───────────────│             │                │
       │                 │                │             │                │
       │                 │ 失败则重试(3次) │             │                │
       │                 │──────┐         │             │                │
       │                 │      │         │             │                │
       │                 │<─────┘         │             │                │
       │                 │                │             │                │
       │                 │                │ Webhook 回调 │                │
       │                 │                │────────────>│                │
       │                 │                │             │ 异步消费       │
       │                 │<─────────────────────────────│                │
       │                 │                │             │                │
       │                 │                │ 投递消息     │                │
       │                 │                │─────────────────────────────>│
       │                 │                │             │                │ 按 msgId 去重
       │                 │                │             │                │──────┐
       │                 │                │             │                │      │
       │                 │                │             │                │<─────┘
```

### 9.4 客户端本地敏感词拦截时序

```text
┌─────────┐     ┌─────────┐     ┌─────────────────┐     ┌────────────┐
│  用户   │     │ 观众 H5 │     │ 本地 DFA 过滤器 │     │ 环信 Web SDK│
└────┬────┘     └────┬────┘     └────────┬────────┘     └─────┬──────┘
     │               │                    │                    │
     │ 输入弹幕内容   │                    │                    │
     │──────────────>│                    │                    │
     │               │ 敏感词匹配检查     │                    │
     │               │───────────────────>│                    │
     │               │     ┌──────────────┴──────────────┐     │
     │               │     │ 命中？                      │     │
     │               │     │                             │     │
     │               │     │ 是 ──→ 提示"包含违规信息"   │     │
     │               │     │         不上报环信          │     │
     │               │     │                             │     │
     │               │     │ 否 ──→ sendMessage(text)    │     │
     │               │     └─────────────────────────────┘     │
     │               │                    │                    │
     │               │                    │ 未命中             │
     │               │───────────────────────────────────────>│
     │               │                    │                    │
     │               │                    │     发送成功       │
     │               │<───────────────────────────────────────│
```

### 9.5 全员禁言开启与状态同步时序

```text
┌─────────────┐     ┌──────────┐     ┌──────────┐     ┌─────────────┐     ┌─────────────┐
│ 助播/导播平台│     │ 业务服务 │     │ 环信 REST│     │ 互动聊天室   │     │ 信令聊天室   │
└──────┬──────┘     └────┬─────┘     └────┬─────┘     └──────┬──────┘     └──────┬──────┘
       │                 │                │                  │                   │
       │ 点击全员禁言     │                │                  │                   │
       │────────────────>│                │                  │                   │
       │                 │ POST /ban      │                  │                   │
       │                 │───────────────>│                  │                   │
       │                 │ 200 OK         │                  │                   │
       │                 │<───────────────│                  │                   │
       │                 │                │ 全员禁言状态变更 │                   │
       │                 │                │─────────────────>│                   │
       │                 │                │                  │                   │
       │                 │ POST /messages/chatrooms (custom: mute_all_notify)     │
       │                 │─────────────────────────────────────────────────────>│
       │                 │                │                  │                   │ (间隔2秒)
       │                 │ POST /messages/chatrooms (custom: mute_all_notify)     │
       │                 │─────────────────────────────────────────────────────>│
       │                 │                │                  │                   │ (间隔2秒)
       │                 │ POST /messages/chatrooms (custom: mute_all_notify)     │
       │                 │─────────────────────────────────────────────────────>│
       │                 │                │                  │                   │
       │                 │                │                  ▼                   ▼
       │                 │                │            ┌─────────────┐     ┌─────────────┐
       │                 │                │            │ 观众/主播 H5│     │ 观众/主播 H5│
       │                 │                │            │ (互动室事件)│     │ (信令室兜底)│
       │                 │                │            └──────┬──────┘     └──────┬──────┘
       │                 │                │                   │                   │
       │                 │                │                   │ onAllMemberMute   │ onMessage
       │                 │                │                   │ StateChanged      │ mute_all_notify
       │                 │                │                   │──────────────────>│
       │                 │                │                   │ 禁用输入框        │ 禁用输入框
       │                 │                │                   │ (UI 更新)         │ (UI 更新)
```

### 9.6 动态频次调整信令时序

```text
┌──────────┐     ┌──────────┐     ┌────────────┐     ┌───────────┐
│ 业务服务 │     │ 环信 REST│     │ 观众/主播 H5│     │ RateLimiter│
└────┬─────┘     └────┬─────┘     └─────┬──────┘     └─────┬─────┘
     │                │                 │                  │
     │ 检测到高并发    │                 │                  │
     │ 需收紧频次      │                 │                  │
     │                │                 │                  │
     │ POST /messages/chatrooms          │                  │
     │ (customEvent: rate_limit)         │                  │
     │───────────────>│                 │                  │
     │                │ 广播至聊天室     │                  │
     │                │────────────────>│                  │
     │                │                 │ 解析 msg         │
     │                │                 │─────────────────>│
     │                │                 │                  │ updateLimit()
     │                │                 │                  │──────┐
     │                │                 │                  │      │
     │                │                 │                  │<─────┘
     │                │                 │ 后续发送按新限制 │ 
     │                │                 │ 进行节流         │
```

---

## 十、安全与性能

| 维度 | 方案 |
|------|------|
| **Token 安全** | 环信 User Token 由服务端生成，有效期建议不要过长；App Token 禁止暴露到前端。 |
| **消息去重** | 所有服务端下发的自定义消息携带业务 `msgId`，客户端幂等去重。 |
| **高优消息保障** | 红包/卡片/优惠券设置 `chatroom_msg_level: "high"`；服务端失败重试 3 次；客户端按 `msgId` 去重。注意消息优先级不保证必达，重要业务状态以业务接口/回调为准。 |
| **大人数房间信息** | 在线人数、热力值、公告、全员禁言状态由业务接口提供，不调用环信聊天室详情接口。 |
| **成员变化感知** | 不依赖 `onMembersJoined` / `onMembersExited`，由服务端通过自定义消息（`customEvent: heat`）主动推送热力值。 |
| **Webhook 抗压** | 环信回调前部署 MQ 削峰，避免高并发直播间消息直接打垮业务服务。 |
| **内容审核** | 客户端本地敏感词库做第一层拦截；环信文本审核服务做第二层兜底；主动文本审核 API 做运营内容强制预审。 |
| **声网拉流** | 观众端弱网自适应、自动播放策略处理（详见声网官方文档）。 |
| **前端内存** | 生产环境关闭环信 Web SDK 控制台日志输出，降低运行时内存开销。 |
| **大人数保障** | 3 万人以上直播提前与环信沟通资源准备，安排压测与专人盯盘。 |
| **禁言兜底** | 大人数场景下全员禁言事件通过信令聊天室多次广播；即使终端未收到事件，发送消息时服务端错误码兜底。 |

---

## 十一、附录：环信官方文档索引

> 以下链接均已逐一验证可达（核实日期 2026-10-30）。

| 功能 | 文档链接 |
|------|----------|
| 创建聊天室 | [server-side/chatroom_create](https://doc.easemob.com/document/server-side/chatroom_create.html) |
| 发送聊天室消息（含优先级） | [server-side/message_chatroom](https://doc.easemob.com/document/server-side/message_chatroom.html) |
| 聊天室全局广播消息 | [server-side/broadcast_to_chatrooms](https://doc.easemob.com/document/server-side/broadcast_to_chatrooms.html) |
| **禁言聊天室全体成员** | [server-side/chatroom_member_mute_all](https://doc.easemob.com/document/server-side/chatroom_member_mute_all.html) |
| **解除聊天室全员禁言** | [server-side/chatroom_member_unmute_all](https://doc.easemob.com/document/server-side/chatroom_member_unmute_all.html) |
| **禁言聊天室成员** | [server-side/chatroom_member_mute](https://doc.easemob.com/document/server-side/chatroom_member_mute.html) |
| **解除聊天室禁言成员** | [server-side/chatroom_member_unmute](https://doc.easemob.com/document/server-side/chatroom_member_unmute.html) |
| **聊天室用户标签禁言** | [server-side/chatroom_user_tag_mute](https://doc.easemob.com/document/server-side/chatroom_user_tag_mute.html) |
| 聊天室全员禁言事件回调 | [server-side/callback_group_room_muteall](https://doc.easemob.com/document/server-side/callback_group_room_muteall.html) |
| 消息回调配置 | [server-side/callback](https://doc.easemob.com/document/server-side/callback.html) |
| **主动文本审核 API** | [server-side/moderation_text_active](https://doc.easemob.com/document/server-side/moderation_text_active.html) |
| 文本审核服务（控制台配置） | [value-added/moderation/moderation_text](https://doc.easemob.com/value-added/moderation/moderation_text.html) |
| 获取 App Token | [server-side/easemob_app_token](https://doc.easemob.com/document/server-side/easemob_app_token.html) |
| 获取 User Token | [server-side/easemob_user_token](https://doc.easemob.com/document/server-side/easemob_user_token.html) |
| 获取历史消息（漫游） | [web/message_retrieve](https://doc.easemob.com/document/web/message_retrieve.html) |
| Web SDK 聊天室管理与事件监听 | [web/room_manage](https://doc.easemob.com/document/web/room_manage.html) |
| Web SDK 用户属性（头像昵称） | [web/userprofile](https://doc.easemob.com/document/web/userprofile.html) |
| Web SDK 消息收发 | [web/message_send_receive](https://doc.easemob.com/document/web/message_send_receive.html) |
| Web SDK 日志 | [web/log](https://doc.easemob.com/document/web/log.html) |
| Java Server SDK 2.0 | [server-side/easemob_server_sdk](https://doc.easemob.com/document/server-side/easemob_server_sdk.html) |
| Web SDK 集成 | [web/quickstart](https://doc.easemob.com/document/web/quickstart.html) |
| Web SDK 更新日志 | [web/releasenote](https://doc.easemob.com/document/web/releasenote.html) |
| 产品限制说明 | [product/limitation](https://doc.easemob.com/product/limitation.html) |

---

## 十二、下一步建议

1. **前端**：搭建 H5 主播 Demo，完成「业务接口获取 chatroomId → Web SDK `client.login` 登录 → `joinChatRoom` 加入聊天室 → 收发 `onMessage` 自定义消息」的最小闭环；同步集成本地敏感词 DFA 过滤器；验证 `ext` 字段携带头像昵称的上屏展示；实现 `onAllMemberMuteStateChanged` 禁言事件的 UI 响应。
2. **后端（Java）**：引入环信 Server SDK 2.0，封装 `EasemobService`，实现：创建聊天室、发送高优先级自定义消息、全员/成员/标签禁言。
3. **后端（Go/Node.js）**：基于 REST API 路径自行封装 HTTP Client，统一处理 App Token 刷新与错误重试。
4. **内容审核**：先在环信控制台开通**文本审核服务**（零代码生效），同时业务服务端搭建敏感词库接口 `/api/antispam/dictionary`，前端做本地拦截，形成双层防护。
5. **动态频次**：在业务接口 `GET /api/live/room/:id` 中增加 `rateLimit` 与 `isAllMuted` 返回字段；前端实现 `RateLimiter` 类；服务端在紧急场景下可发送 `customEvent: rate_limit` 信令动态调整。
6. **全员禁言**：
   - 管理后台接入环信全员禁言 REST API（`POST /chatrooms/{chatroom_id}/ban`）。
   - 前端实现 `onAllMemberMuteStateChanged` 事件监听，实时更新输入框状态。
   - 大人数场景下，在信令聊天室中实现 `mute_all_notify` 多次广播兜底机制。
7. **上线准备**：
   - 与环信商务沟通确认**聊天室最大人数**、开通**聊天室漫游消息**、按需上调**发送限频**、开通**标签禁言**与**主动文本审核 API**。
   - 生产环境关闭 Web SDK 控制台日志（`setConsoleLogEnabled(false)`）。
   - 若规划 3 万人以上直播，提前 1~2 周与环信报备并安排压测。
8. **联调**：前后端对齐自定义消息 JSON 协议（`customEvent` + `customExts` + `msgId` + `ext`），确认高优先级消息与客户端去重逻辑。
