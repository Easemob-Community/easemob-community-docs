import { registerDefaultSdkAdapterFactory } from '@easemob-community/uikit-core'
import type { SdkAdapter } from '@easemob-community/uikit-sdk-contract'

async function doNothing() {}

async function emptyList() {
  return []
}

registerDefaultSdkAdapterFactory(() => {
  // 文档演示的消息、联系人和状态来自本地示例，资料回查没有额外数据。
  const offlineAdapter = {
    currentUserId: '',
    isConnected: false,
    capabilities: {
      combineMessage: true,
      multiBodyMessage: true,
      pinnedMessage: true,
      streamingMessage: true,
      groupReadReceipt: true,
    },
    init: doNothing,
    login: doNothing,
    logout: doNothing,
    subscribe: () => () => {},
    domains: {
      message: {},
      conversation: { refresh: doNothing },
      contact: {},
      group: { fetchGroupInfo: async (groupId: string) => ({ groupId }) },
      presence: {
        subscribe: doNothing,
        unsubscribe: doNothing,
        fetchStatus: emptyList,
        publish: doNothing,
      },
      userInfo: {
        fetchUserInfos: emptyList,
        updateOwnInfo: async () => undefined,
        updateOwnInfoByAttribute: async () => undefined,
        subscribeUserInfos: doNothing,
        unsubscribeUsersInfo: doNothing,
        getSubscribedUsers: emptyList,
      },
    },
  } satisfies Partial<Omit<SdkAdapter, 'domains'>> & {
    domains: {
      [Name in keyof SdkAdapter['domains']]: Partial<SdkAdapter['domains'][Name]>
    }
  }

  // 仅实现离线演示调用的端口，不提供真实 SDK 的消息发送或数据访问能力。
  return offlineAdapter as SdkAdapter
})
