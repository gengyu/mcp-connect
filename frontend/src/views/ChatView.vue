<template>
  <div class="flex h-[calc(100vh-8rem)]">
    <!-- Sidebar -->
    <div class="w-64 bg-white border-r border-gray-200 flex flex-col">
      <div class="p-4 border-b border-gray-200">
        <button
          @click="createNewSession"
          class="w-full btn-primary flex items-center justify-center space-x-2"
        >
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
          </svg>
          <span>新建聊天</span>
        </button>
      </div>
      
      <div class="flex-1 overflow-y-auto p-4">
        <div class="space-y-2">
          <div
            v-for="session in sessions"
            :key="session.id"
            @click="loadSession(session.id)"
            class="p-3 rounded-lg cursor-pointer transition-colors duration-200"
            :class="{
              'bg-primary-50 border border-primary-200': currentSessionId === session.id,
              'hover:bg-gray-50': currentSessionId !== session.id
            }"
          >
            <div class="text-sm font-medium text-gray-900 truncate">
              {{ getSessionTitle(session) }}
            </div>
            <div class="text-xs text-gray-500 mt-1">
              {{ formatDate(session.updatedAt) }}
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Main Chat Area -->
    <div class="flex-1 flex flex-col">
      <!-- Messages -->
      <div class="flex-1 overflow-y-auto p-6 space-y-4" ref="messagesContainer">
        <div v-if="!hasMessages" class="text-center text-gray-500 mt-20">
          <div class="text-6xl mb-4">💬</div>
          <h2 class="text-2xl font-semibold mb-2">欢迎使用 MCP 连接器</h2>
          <p class="text-lg">开始对话，通过自然语言执行命令</p>
          <div class="mt-8 text-sm">
            <p class="mb-2">试试问：</p>
            <div class="space-y-1">
              <p class="text-primary-600">"搜索热门新闻并保存到文件"</p>
              <p class="text-primary-600">"创建新目录并列出内容"</p>
              <p class="text-primary-600">"帮我整理文件"</p>
            </div>
          </div>
        </div>

        <div v-for="message in messages" :key="message.id" class="flex">
          <div
            class="max-w-xs lg:max-w-md px-4 py-2 rounded-lg"
            :class="{
              'bg-primary-600 text-white ml-auto': message.role === 'user',
              'bg-gray-100 text-gray-800 mr-auto': message.role === 'assistant'
            }"
          >
            <div class="whitespace-pre-wrap" v-html="formatMessage(message.content)"></div>
            
            <!-- Tool calls display -->
            <div v-if="message.toolCalls && message.toolCalls.length > 0" class="mt-2 text-xs opacity-75">
              <div class="font-semibold mb-1">使用的工具：</div>
              <div v-for="tool in message.toolCalls" :key="tool.id" class="mb-1">
                {{ tool.function.name }}
              </div>
            </div>
            
            <div class="text-xs opacity-75 mt-1">
              {{ formatTime(message.timestamp) }}
            </div>
          </div>
        </div>

        <!-- Typing indicator -->
        <div v-if="isTyping" class="flex">
          <div class="bg-gray-100 text-gray-800 rounded-lg px-4 py-2 mr-auto">
            <div class="typing-indicator">
              <div class="typing-dot" style="animation-delay: 0ms"></div>
              <div class="typing-dot" style="animation-delay: 150ms"></div>
              <div class="typing-dot" style="animation-delay: 300ms"></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Input Area -->
      <div class="border-t border-gray-200 p-4">
        <div v-if="error" class="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
          <div class="flex items-center justify-between">
            <span class="text-red-800 text-sm">{{ error }}</span>
            <button @click="clearError" class="text-red-600 hover:text-red-800">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
        
        <div class="flex space-x-4">
          <input
            v-model="inputMessage"
            @keypress.enter="sendMessage"
            :disabled="!isConnected || isTyping"
            placeholder="输入您的消息..."
            class="flex-1 input-field"
          />
          <button
            @click="sendMessage"
            :disabled="!isConnected || isTyping || !inputMessage.trim()"
            class="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
        
        <div class="mt-2 text-xs text-gray-500">
          <span :class="{ 'text-green-600': isConnected, 'text-red-600': !isConnected }">
            {{ isConnected ? '已连接' : '已断开' }}
          </span>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, nextTick, watch } from 'vue'
import { useChatStore } from '../stores/chat'
import { storeToRefs } from 'pinia'
import { marked } from 'marked'

const chatStore = useChatStore()
const {
  isConnected,
  isTyping,
  currentSessionId,
  sessions,
  messages,
  error,
  hasMessages
} = storeToRefs(chatStore)

const inputMessage = ref('')
const messagesContainer = ref<HTMLElement>()

// Auto-scroll to bottom when new messages arrive
watch(messages, async () => {
  await nextTick()
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
}, { deep: true })

watch(isTyping, async () => {
  await nextTick()
  if (messagesContainer.value) {
    messagesContainer.value.scrollTop = messagesContainer.value.scrollHeight
  }
})

const sendMessage = () => {
  if (!inputMessage.value.trim()) return
  
  chatStore.sendMessage(inputMessage.value)
  inputMessage.value = ''
}

const createNewSession = () => {
  chatStore.createSession()
}

const loadSession = (sessionId: string) => {
  chatStore.loadSession(sessionId)
}

const clearError = () => {
  chatStore.clearError()
}

const formatMessage = (content: string) => {
  try {
    return marked(content)
  } catch {
    return content.replace(/\n/g, '<br>')
  }
}

const formatTime = (date: Date | string | number) => {
  const d = new Date(date)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const formatDate = (date: Date | string | number) => {
  const d = new Date(date)
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' })
}

const getSessionTitle = (session: any) => {
  if (session.messages && session.messages.length > 0) {
    const firstUserMessage = session.messages.find((m: any) => m.role === 'user')
    if (firstUserMessage) {
      return firstUserMessage.content.slice(0, 50) + (firstUserMessage.content.length > 50 ? '...' : '')
    }
  }
  return '新建聊天'
}

onMounted(() => {
  chatStore.connect()
  chatStore.getSessions()
})

onUnmounted(() => {
  chatStore.disconnect()
})
</script>