<template>
  <div class="px-4 sm:px-6 lg:px-8">
    <div class="sm:flex sm:items-center">
      <div class="sm:flex-auto">
        <h1 class="text-2xl font-semibold text-gray-900">设置</h1>
        <p class="mt-2 text-sm text-gray-700">
          配置您的 MCP 连接器应用程序设置。
        </p>
      </div>
    </div>

    <div class="mt-8 space-y-8">
      <!-- API Configuration -->
      <div class="card p-6">
        <h2 class="text-lg font-medium text-gray-900 mb-4">API 配置</h2>
        
        <div class="space-y-4">
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              OpenAI API 密钥
            </label>
            <div class="flex space-x-2">
              <input
                v-model="apiKey"
                :type="showApiKey ? 'text' : 'password'"
                class="flex-1 input-field"
                placeholder="sk-..."
              />
              <button
                @click="showApiKey = !showApiKey"
                class="btn-secondary"
                type="button"
              >
                {{ showApiKey ? 'Hide' : 'Show' }}
              </button>
            </div>
            <p class="mt-1 text-xs text-gray-500">
              您的 API 密钥存储在本地并直接发送给 OpenAI。
            </p>
          </div>
          
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              Base URL
            </label>
            <input
              v-model="baseUrl"
              type="text"
              class="input-field"
              placeholder="https://api.openai.com/v1"
            />
            <p class="mt-1 text-xs text-gray-500">
              API 基础 URL，留空使用默认 OpenAI 端点。
            </p>
          </div>
          
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              模型
            </label>
            <select v-model="selectedModel" class="input-field">
              <option value="gpt-4-turbo-preview">GPT-4 Turbo</option>
              <option value="gpt-4">GPT-4</option>
              <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
              <option value="custom">自定义模型</option>
            </select>
          </div>
          
          <div v-if="selectedModel === 'custom'">
            <label class="block text-sm font-medium text-gray-700 mb-1">
              自定义模型名称
            </label>
            <input
              v-model="customModel"
              type="text"
              class="input-field"
              placeholder="输入自定义模型名称"
            />
          </div>
          
          <div class="flex justify-end">
            <button @click="saveApiSettings" class="btn-primary">
              保存 API 设置
            </button>
          </div>
        </div>
      </div>

      <!-- Connection Status -->
      <div class="card p-6">
        <h2 class="text-lg font-medium text-gray-900 mb-4">连接状态</h2>
        
        <div class="space-y-3">
          <div class="flex items-center justify-between">
            <span class="text-sm text-gray-700">后端服务器</span>
            <span class="flex items-center space-x-2">
              <div
                class="w-2 h-2 rounded-full"
                :class="{
                  'bg-green-500': backendStatus === 'connected',
                  'bg-red-500': backendStatus === 'disconnected',
                  'bg-yellow-500': backendStatus === 'connecting'
                }"
              ></div>
              <span class="text-sm capitalize">{{ getBackendStatusText(backendStatus) }}</span>
            </span>
          </div>
          
          <div class="flex items-center justify-between">
            <span class="text-sm text-gray-700">WebSocket</span>
            <span class="flex items-center space-x-2">
              <div
                class="w-2 h-2 rounded-full"
                :class="{
                  'bg-green-500': isConnected,
                  'bg-red-500': !isConnected
                }"
              ></div>
              <span class="text-sm">{{ isConnected ? '已连接' : '已断开' }}</span>
            </span>
          </div>
        </div>
        
        <div class="mt-4 flex space-x-3">
          <button @click="checkBackendStatus" class="btn-secondary">
            检查状态
          </button>
          <button @click="reconnectWebSocket" class="btn-secondary">
            重新连接 WebSocket
          </button>
        </div>
      </div>

      <!-- Application Info -->
      <div class="card p-6">
        <h2 class="text-lg font-medium text-gray-900 mb-4">应用程序信息</h2>
        
        <div class="space-y-3">
          <div class="flex justify-between">
            <span class="text-sm text-gray-700">版本</span>
            <span class="text-sm text-gray-900">1.0.0</span>
          </div>
          
          <div class="flex justify-between">
            <span class="text-sm text-gray-700">前端</span>
            <span class="text-sm text-gray-900">Vue 3 + TypeScript</span>
          </div>
          
          <div class="flex justify-between">
            <span class="text-sm text-gray-700">后端</span>
            <span class="text-sm text-gray-900">NestJS + MCP SDK</span>
          </div>
          
          <div class="flex justify-between">
            <span class="text-sm text-gray-700">可用工具</span>
            <span class="text-sm text-gray-900">{{ toolCount }}</span>
          </div>
        </div>
      </div>

      <!-- Data Management -->
      <div class="card p-6">
        <h2 class="text-lg font-medium text-gray-900 mb-4">数据管理</h2>
        
        <div class="space-y-4">
          <div>
            <h3 class="text-sm font-medium text-gray-700 mb-2">聊天会话</h3>
            <p class="text-xs text-gray-500 mb-3">
              清除所有聊天历史和会话。此操作无法撤销。
            </p>
            <button
              @click="clearChatData"
              class="bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200"
            >
              清除所有聊天数据
            </button>
          </div>
          
          <div>
            <h3 class="text-sm font-medium text-gray-700 mb-2">应用程序数据</h3>
            <p class="text-xs text-gray-500 mb-3">
              将所有应用程序设置重置为默认值。
            </p>
            <button
              @click="resetSettings"
              class="bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-lg transition-colors duration-200"
            >
              重置所有设置
            </button>
          </div>
        </div>
      </div>

      <!-- About -->
      <div class="card p-6">
        <h2 class="text-lg font-medium text-gray-900 mb-4">关于 MCP 连接器</h2>
        
        <div class="prose prose-sm text-gray-600">
          <p>
            MCP 连接器是一个通过自然语言输入执行用户命令的客户端应用程序，
            集成大型语言模型并通过模型上下文协议 (MCP) 实现工具功能。
          </p>
          
          <p class="mt-3">
            <strong>主要功能：</strong>
          </p>
          <ul class="mt-2 space-y-1">
            <li>自然语言命令执行</li>
            <li>MCP 工具集成</li>
            <li>实时聊天界面</li>
            <li>动态工具管理</li>
            <li>迭代式 LLM 对话</li>
          </ul>
          
          <p class="mt-3">
            <strong>技术栈：</strong> Node.js, NestJS, Vue 3, TailwindCSS, Socket.IO
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useChatStore } from '../stores/chat'
import { useToolsStore } from '../stores/tools'
import { storeToRefs } from 'pinia'
import axios from 'axios'

const chatStore = useChatStore()
const toolsStore = useToolsStore()
const { isConnected } = storeToRefs(chatStore)
const { tools } = storeToRefs(toolsStore)

const apiKey = ref('')
const baseUrl = ref('')
const showApiKey = ref(false)
const selectedModel = ref('gpt-4-turbo-preview')
const customModel = ref('')
const backendStatus = ref<'connected' | 'disconnected' | 'connecting'>('disconnected')

const toolCount = ref(0)

const saveApiSettings = () => {
  localStorage.setItem('openai_api_key', apiKey.value)
  localStorage.setItem('openai_base_url', baseUrl.value)
  localStorage.setItem('selected_model', selectedModel.value)
  localStorage.setItem('custom_model', customModel.value)
  
  // Show success message
  alert('API设置已保存')
}

const loadSettings = () => {
  apiKey.value = localStorage.getItem('openai_api_key') || ''
  baseUrl.value = localStorage.getItem('openai_base_url') || ''
  selectedModel.value = localStorage.getItem('selected_model') || 'gpt-4-turbo-preview'
  customModel.value = localStorage.getItem('custom_model') || ''
}

const checkBackendStatus = () => {
  backendStatus.value = 'connecting'
  // 这里应该调用后端API检查状态
  // axios.get('/api/health').then(response => {
  //   if (response.status === 200) {
  //     backendStatus.value = 'connected'
  //   }
  // }).catch(error => {
  //   backendStatus.value = 'disconnected'
  //   console.error('检查后端状态失败:', error)
  // })
  
  // 模拟检查
  setTimeout(() => {
    backendStatus.value = 'connected'
  }, 1000)
}

const reconnectWebSocket = () => {
  chatStore.disconnect()
  setTimeout(() => {
    chatStore.connect()
  }, 1000)
}

const clearChatData = () => {
  if (confirm('确定要清除所有聊天数据吗？此操作无法撤销。')) {
    chatStore.clearAllSessions()
    alert('聊天数据清除成功！')
  }
}

const resetSettings = () => {
  if (confirm('确定要重置所有设置吗？此操作无法撤销。')) {
    localStorage.clear()
    loadSettings()
    alert('设置重置成功！')
  }
}

const updateToolCount = () => {
  toolCount.value = tools.value.length
}

const getBackendStatusText = (status: string) => {
  switch (status) {
    case 'connected': return '已连接'
    case 'disconnected': return '已断开'
    case 'connecting': return '连接中'
    default: return status
  }
}

onMounted(async () => {
  loadSettings()
  await checkBackendStatus()
  await toolsStore.fetchTools()
  updateToolCount()
})
</script>