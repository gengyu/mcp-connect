<template>
  <div class="px-4 sm:px-6 lg:px-8">
    <div class="sm:flex sm:items-center">
      <div class="sm:flex-auto">
        <h1 class="text-2xl font-semibold text-gray-900">MCP 工具</h1>
        <p class="mt-2 text-sm text-gray-700">
          管理您的模型上下文协议工具和客户端。
        </p>
      </div>
      <div class="mt-4 sm:mt-0 sm:ml-16 sm:flex-none">
        <button
          @click="showAddClientModal = true"
          class="btn-primary"
        >
          添加客户端
        </button>
      </div>
    </div>

    <!-- Error Display -->
    <div v-if="error" class="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
      <div class="flex items-center justify-between">
        <span class="text-red-800">{{ error }}</span>
        <button @click="clearError" class="text-red-600 hover:text-red-800">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>

    <!-- Tabs -->
    <div class="mt-8">
      <div class="border-b border-gray-200">
        <nav class="-mb-px flex space-x-8">
          <button
            @click="activeTab = 'tools'"
            :class="{
              'border-primary-500 text-primary-600': activeTab === 'tools',
              'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300': activeTab !== 'tools'
            }"
            class="whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm"
          >
            可用工具 ({{ tools.length }})
          </button>
          <button
            @click="activeTab = 'clients'"
            :class="{
              'border-primary-500 text-primary-600': activeTab === 'clients',
              'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300': activeTab !== 'clients'
            }"
            class="whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm"
          >
            MCP 客户端 ({{ clients.length }})
          </button>
        </nav>
      </div>
    </div>

    <!-- Tools Tab -->
    <div v-if="activeTab === 'tools'" class="mt-6">
      <div v-if="loading" class="text-center py-8">
        <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        <p class="mt-2 text-gray-600">加载工具中...</p>
      </div>
      
      <div v-else-if="tools.length === 0" class="text-center py-8">
        <div class="text-4xl mb-4">🔧</div>
        <h3 class="text-lg font-medium text-gray-900 mb-2">暂无可用工具</h3>
        <p class="text-gray-600">添加 MCP 客户端以查看可用工具。</p>
      </div>
      
      <div v-else class="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="tool in tools"
          :key="tool.function.name"
          class="card p-6 hover:shadow-md transition-shadow duration-200"
        >
          <div class="flex items-start justify-between">
            <div class="flex-1">
              <h3 class="text-lg font-medium text-gray-900 mb-2">
                {{ tool.function.name }}
              </h3>
              <p class="text-sm text-gray-600 mb-4">
                {{ tool.function.description || '暂无描述' }}
              </p>
              
              <!-- Parameters -->
              <div v-if="tool.function.parameters && Object.keys(tool.function.parameters.properties || {}).length > 0">
                <h4 class="text-sm font-medium text-gray-700 mb-2">参数：</h4>
                <div class="space-y-1">
                  <div
                    v-for="(param, name) in tool.function.parameters.properties"
                    :key="name"
                    class="text-xs text-gray-600"
                  >
                    <span class="font-mono bg-gray-100 px-1 rounded">{{ name }}</span>
                    <span v-if="param.type" class="ml-1">({{ param.type }})</span>
                    <span v-if="tool.function.parameters.required?.includes(name)" class="text-red-500 ml-1">*</span>
                  </div>
                </div>
              </div>
            </div>
            
            <button
              @click="testTool(tool)"
              class="ml-4 btn-secondary text-xs"
              :disabled="loading"
            >
              测试
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Clients Tab -->
    <div v-if="activeTab === 'clients'" class="mt-6">
      <div v-if="loading" class="text-center py-8">
        <div class="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        <p class="mt-2 text-gray-600">加载客户端中...</p>
      </div>
      
      <div v-else-if="clients.length === 0" class="text-center py-8">
        <div class="text-4xl mb-4">🔌</div>
        <h3 class="text-lg font-medium text-gray-900 mb-2">未配置 MCP 客户端</h3>
        <p class="text-gray-600">添加您的第一个 MCP 客户端开始使用。</p>
      </div>
      
      <div v-else class="space-y-4">
        <div
          v-for="client in clients"
          :key="client.name"
          class="card p-6"
        >
          <div class="flex items-start justify-between">
            <div class="flex-1">
              <h3 class="text-lg font-medium text-gray-900 mb-2">
                {{ client.name }}
              </h3>
              <div class="text-sm text-gray-600 space-y-1">
                <p><span class="font-medium">命令：</span> {{ client.command }}</p>
                <p v-if="client.args && client.args.length > 0">
                  <span class="font-medium">参数：</span> {{ client.args.join(' ') }}
                </p>
                <p v-if="client.env && Object.keys(client.env).length > 0">
                  <span class="font-medium">环境变量：</span>
                  <span class="ml-1 font-mono text-xs bg-gray-100 px-1 rounded" v-for="(value, key) in client.env" :key="key">
                    {{ key }}={{ value }}
                  </span>
                </p>
              </div>
            </div>
            
            <div class="ml-4 flex space-x-2">
              <div class="flex items-center space-x-2">
                <div class="w-3 h-3 rounded-full" :class="{
                  'bg-green-500': client.status === 'running',
                  'bg-red-500': client.status === 'stopped',
                  'bg-yellow-500': client.status === 'paused'
                }"></div>
                <span class="text-sm px-3 py-1.5 rounded-full font-medium" :class="{
                  'bg-green-100 text-green-800': client.status === 'running',
                  'bg-red-100 text-red-800': client.status === 'stopped',
                  'bg-yellow-100 text-yellow-800': client.status === 'paused'
                }">{{ getStatusText(client.status) }}</span>
              </div>
              <button
                @click="toggleClientStatus(client.name)"
                class="text-blue-600 hover:text-blue-800 p-2"
                :disabled="loading"
                :title="client.status === 'running' ? '暂停' : '启动'"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path v-if="client.status === 'running'" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 9v6m4-6v6" />
                  <path v-else stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.828 14.828a4 4 0 01-5.656 0M9 10h1m4 0h1m-6 4h8m-9-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </button>
              <button
                @click="restartClient(client.name)"
                class="text-green-600 hover:text-green-800 p-2"
                :disabled="loading"
                title="重启"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
              <button
                @click="configureClient(client)"
                class="text-gray-600 hover:text-gray-800 p-2"
                :disabled="loading"
                title="配置"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
              </button>
              <button
                @click="toolsStore.removeClient(client.name)"
                class="text-red-600 hover:text-red-800 p-2"
                :disabled="loading"
                title="删除客户端"
              >
                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Add Client Modal -->
    <div v-if="showAddClientModal" class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div class="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div class="mt-3">
          <h3 class="text-lg font-medium text-gray-900 mb-4">添加 MCP 客户端</h3>
          
          <form @submit.prevent="addClient">
            <div class="space-y-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">名称</label>
                <input
                  v-model="newClient.name"
                  type="text"
                  required
                  class="input-field"
                  placeholder="例如：filesystem"
                />
              </div>
              
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">命令</label>
                <input
                  v-model="newClient.command"
                  type="text"
                  required
                  class="input-field"
                  placeholder="例如：npx"
                />
              </div>
              
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">参数（每行一个）</label>
                <textarea
                  v-model="argsText"
                  class="input-field"
                  rows="3"
                  placeholder="例如：\n-y\n@modelcontextprotocol/server-filesystem\n/tmp"
                ></textarea>
              </div>
            </div>
            
            <div class="flex justify-end space-x-3 mt-6">
              <button
                type="button"
                @click="cancelAddClient"
                class="btn-secondary"
              >
                取消
              </button>
              <button
                type="submit"
                :disabled="loading"
                class="btn-primary disabled:opacity-50"
              >
                添加客户端
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- Tool Test Modal -->
    <div v-if="showTestModal" class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div class="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div class="mt-3">
          <h3 class="text-lg font-medium text-gray-900 mb-4">测试工具：{{ selectedTool?.function.name }}</h3>
          
          <form @submit.prevent="executeTestTool">
            <div class="space-y-4">
              <div v-if="selectedTool?.function.parameters?.properties">
                <div
                  v-for="(param, name) in selectedTool.function.parameters.properties"
                  :key="name"
                  class="space-y-2"
                >
                  <label class="block text-sm font-medium text-gray-700">
                    {{ name }}
                    <span v-if="selectedTool.function.parameters.required?.includes(name)" class="text-red-500">*</span>
                  </label>
                  <input
                    v-model="testParameters[name]"
                    :type="param.type === 'number' ? 'number' : 'text'"
                    :required="selectedTool.function.parameters.required?.includes(name)"
                    class="input-field"
                    :placeholder="param.description || `输入 ${name}`"
                  />
                </div>
              </div>
              
              <div v-else class="text-sm text-gray-600">
                此工具不需要任何参数。
              </div>
            </div>
            
            <div class="flex justify-end space-x-3 mt-6">
              <button
                type="button"
                @click="cancelTestTool"
                class="btn-secondary"
              >
                取消
              </button>
              <button
                type="submit"
                :disabled="loading"
                class="btn-primary disabled:opacity-50"
              >
                执行
              </button>
            </div>
          </form>
          
          <!-- Test Result -->
          <div v-if="testResult" class="mt-4 p-3 rounded-lg" :class="{
            'bg-green-50 border border-green-200': testResult.success,
            'bg-red-50 border border-red-200': !testResult.success
          }">
            <h4 class="font-medium mb-2" :class="{
              'text-green-800': testResult.success,
              'text-red-800': !testResult.success
            }">
              {{ testResult.success ? '成功' : '错误' }}
            </h4>
            <pre class="text-xs whitespace-pre-wrap" :class="{
              'text-green-700': testResult.success,
              'text-red-700': !testResult.success
            }">{{ JSON.stringify(testResult.success ? testResult.result : testResult.error, null, 2) }}</pre>
          </div>
        </div>
      </div>
    </div>

    <!-- Client Configuration Modal -->
    <div v-if="showConfigModal" class="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div class="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div class="mt-3">
          <h3 class="text-lg font-medium text-gray-900 mb-4">配置客户端：{{ selectedClient?.name }}</h3>
          
          <form @submit.prevent="updateClientConfig">
            <div class="space-y-4">
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">
                  名称
                </label>
                <input
                  v-model="configForm.name"
                  type="text"
                  required
                  class="input-field"
                  placeholder="客户端名称"
                />
              </div>
              
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">
                  命令
                </label>
                <input
                  v-model="configForm.command"
                  type="text"
                  required
                  class="input-field"
                  placeholder="例如：npx"
                />
              </div>
              
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">
                  参数
                </label>
                <textarea
                  v-model="configForm.args"
                  class="input-field"
                  rows="3"
                  placeholder="例如：\n-y\n@modelcontextprotocol/server-filesystem\n/tmp"
                ></textarea>
              </div>
              
              <div>
                <label class="block text-sm font-medium text-gray-700 mb-1">
                  环境变量
                </label>
                <textarea
                  v-model="configForm.env"
                  class="input-field"
                  rows="2"
                  placeholder="例如：\nKEY1=value1\nKEY2=value2"
                ></textarea>
              </div>
            </div>
            
            <div class="flex justify-end space-x-3 mt-6">
              <button
                type="button"
                @click="cancelConfigClient"
                class="btn-secondary"
              >
                取消
              </button>
              <button
                type="submit"
                :disabled="loading"
                class="btn-primary disabled:opacity-50"
              >
                保存配置
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useToolsStore, type McpTool, type McpClient } from '../stores/tools'
import { storeToRefs } from 'pinia'

const toolsStore = useToolsStore()
const { tools, clients, loading, error } = storeToRefs(toolsStore)

const activeTab = ref('tools')
const showAddClientModal = ref(false)
const showTestModal = ref(false)
const showConfigModal = ref(false)
const selectedTool = ref<McpTool | null>(null)
const selectedClient = ref<McpClient | null>(null)
const testParameters = ref<Record<string, any>>({})
const testResult = ref<any>(null)
const configForm = ref({
  name: '',
  command: '',
  args: '',
  env: ''
})

const newClient = ref<McpClient>({
  name: '',
  command: '',
  args: [],
})

const argsText = ref('')

const clearError = () => {
  toolsStore.clearError()
}

const addClient = async () => {
  const client = {
    ...newClient.value,
    args: argsText.value.split('\n').filter(arg => arg.trim()).map(arg => arg.trim()),
  }
  
  const success = await toolsStore.addClient(client)
  if (success) {
    cancelAddClient()
  }
}

const cancelAddClient = () => {
  showAddClientModal.value = false
  newClient.value = { name: '', command: '', args: [] }
  argsText.value = ''
}

const removeClient = async (clientName: string) => {
  if (confirm(`确定要删除 "${clientName}" 客户端吗？`)) {
    await toolsStore.removeClient(clientName)
  }
}

const getStatusText = (status: string) => {
  switch (status) {
    case 'running': return '运行中'
    case 'stopped': return '已停止'
    case 'paused': return '已暂停'
    default: return '未知'
  }
}

const toggleClientStatus = async (clientName: string) => {
  const client = clients.value.find(c => c.name === clientName)
  if (!client) return
  
  if (client.status === 'running') {
    await toolsStore.pauseClient(clientName)
  } else {
    await toolsStore.resumeClient(clientName)
  }
}

const restartClient = async (clientName: string) => {
  await toolsStore.restartClient(clientName)
}

const configureClient = (client: McpClient) => {
  selectedClient.value = client
  configForm.value = {
    name: client.name,
    command: client.command,
    args: client.args?.join('\n') || '',
    env: client.env ? Object.entries(client.env).map(([k, v]) => `${k}=${v}`).join('\n') : ''
  }
  showConfigModal.value = true
}

const updateClientConfig = async () => {
  if (!selectedClient.value) return
  
  const config = {
    name: configForm.value.name,
    command: configForm.value.command,
    args: configForm.value.args.split('\n').filter(arg => arg.trim()),
    env: configForm.value.env.split('\n').reduce((acc, line) => {
      const [key, value] = line.split('=')
      if (key && value) acc[key.trim()] = value.trim()
      return acc
    }, {} as Record<string, string>)
  }
  
  const success = await toolsStore.updateClientConfig(selectedClient.value.name, config)
  if (success) {
    showConfigModal.value = false
  }
}

const cancelConfigClient = () => {
  showConfigModal.value = false
  selectedClient.value = null
  configForm.value = {
    name: '',
    command: '',
    args: '',
    env: ''
  }
}

const testTool = (tool: McpTool) => {
  selectedTool.value = tool
  testParameters.value = {}
  testResult.value = null
  showTestModal.value = true
}

const executeTestTool = async () => {
  if (!selectedTool.value) return
  
  const result = await toolsStore.executeTool(
    selectedTool.value.function.name,
    testParameters.value
  )
  
  testResult.value = result
}

const cancelTestTool = () => {
  showTestModal.value = false
  selectedTool.value = null
  testParameters.value = {}
  testResult.value = null
}

onMounted(async () => {
  await toolsStore.fetchTools()
  await toolsStore.fetchClients()
})
</script>