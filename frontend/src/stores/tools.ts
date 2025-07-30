import { defineStore } from 'pinia'
import { ref } from 'vue'
import axios from 'axios'

export interface McpTool {
  type: 'function'
  function: {
    name: string
    description: string
    parameters: any
  }
}

export interface McpClient {
  name: string
  command: string
  args?: string[]
  env?: Record<string, string>
  status?: 'running' | 'stopped' | 'paused'
}

export interface ToolExecutionResult {
  success: boolean
  result?: any
  error?: string
}

export const useToolsStore = defineStore('tools', () => {
  // State
  const tools = ref<McpTool[]>([])
  const clients = ref<McpClient[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)

  // Actions
  const fetchTools = async () => {
    try {
      loading.value = true
      error.value = null
      
      const response = await axios.get('/api/mcp/tools')
      tools.value = response.data
    } catch (err: any) {
      error.value = err.response?.data?.message || err.message || 'Failed to fetch tools'
      console.error('Error fetching tools:', err)
    } finally {
      loading.value = false
    }
  }

  const fetchClients = async () => {
    try {
      loading.value = true
      error.value = null
      
      const response = await axios.get('/api/mcp/clients')
      clients.value = response.data
    } catch (err: any) {
      error.value = err.response?.data?.message || err.message || 'Failed to fetch clients'
      console.error('Error fetching clients:', err)
    } finally {
      loading.value = false
    }
  }

  const executeTool = async (toolName: string, parameters: any): Promise<ToolExecutionResult> => {
    try {
      loading.value = true
      error.value = null
      
      const response = await axios.post('/api/mcp/execute', {
        toolName,
        parameters,
      })
      
      return response.data
    } catch (err: any) {
      const errorMessage = err.response?.data?.message || err.message || 'Tool execution failed'
      error.value = errorMessage
      console.error('Error executing tool:', err)
      
      return {
        success: false,
        error: errorMessage,
      }
    } finally {
      loading.value = false
    }
  }

  const addClient = async (client: McpClient): Promise<boolean> => {
    try {
      loading.value = true
      error.value = null
      
      const response = await axios.post('/api/mcp/clients', client)
      
      if (response.data.success) {
        await fetchClients()
        await fetchTools()
        return true
      }
      
      return false
    } catch (err: any) {
      error.value = err.response?.data?.message || err.message || 'Failed to add client'
      console.error('Error adding client:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  const removeClient = async (clientName: string): Promise<boolean> => {
    try {
      loading.value = true
      error.value = null
      
      const response = await axios.delete(`/api/mcp/clients/${clientName}`)
      
      if (response.data.success) {
        await fetchClients()
        await fetchTools()
        return true
      }
      
      return false
    } catch (err: any) {
      error.value = err.response?.data?.message || err.message || 'Failed to remove client'
      console.error('Error removing client:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  const pauseClient = async (clientName: string): Promise<boolean> => {
    try {
      loading.value = true
      error.value = null
      
      const response = await axios.post(`/api/mcp/clients/${clientName}/pause`)
      
      if (response.data.success) {
        await fetchClients()
        return true
      }
      
      return false
    } catch (err: any) {
      error.value = err.response?.data?.message || err.message || 'Failed to pause client'
      console.error('Error pausing client:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  const resumeClient = async (clientName: string): Promise<boolean> => {
    try {
      loading.value = true
      error.value = null
      
      const response = await axios.post(`/api/mcp/clients/${clientName}/resume`)
      
      if (response.data.success) {
        await fetchClients()
        return true
      }
      
      return false
    } catch (err: any) {
      error.value = err.response?.data?.message || err.message || 'Failed to resume client'
      console.error('Error resuming client:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  const restartClient = async (clientName: string): Promise<boolean> => {
    try {
      loading.value = true
      error.value = null
      
      const response = await axios.post(`/api/mcp/clients/${clientName}/restart`)
      
      if (response.data.success) {
        await fetchClients()
        await fetchTools()
        return true
      }
      
      return false
    } catch (err: any) {
      error.value = err.response?.data?.message || err.message || 'Failed to restart client'
      console.error('Error restarting client:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  const updateClientConfig = async (clientName: string, config: Partial<McpClient>): Promise<boolean> => {
    try {
      loading.value = true
      error.value = null
      
      const response = await axios.put(`/api/mcp/clients/${clientName}/config`, config)
      
      if (response.data.success) {
        await fetchClients()
        await fetchTools()
        return true
      }
      
      return false
    } catch (err: any) {
      error.value = err.response?.data?.message || err.message || 'Failed to update client config'
      console.error('Error updating client config:', err)
      return false
    } finally {
      loading.value = false
    }
  }

  const clearError = () => {
    error.value = null
  }

  return {
    // State
    tools,
    clients,
    loading,
    error,
    
    // Actions
    fetchTools,
    fetchClients,
    executeTool,
    addClient,
    removeClient,
    pauseClient,
    resumeClient,
    restartClient,
    updateClientConfig,
    clearError,
  }
})