import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { io, Socket } from 'socket.io-client'

export interface Message {
  id: string
  role: 'user' | 'assistant' | 'system'
  content: string
  timestamp: Date
  toolCalls?: any[]
  toolResults?: any[]
}

export interface ChatSession {
  id: string
  messages: Message[]
  createdAt: Date
  updatedAt: Date
}

export const useChatStore = defineStore('chat', () => {
  // State
  const socket = ref<Socket | null>(null)
  const isConnected = ref(false)
  const isTyping = ref(false)
  const currentSessionId = ref<string | null>(null)
  const sessions = ref<ChatSession[]>([])
  const messages = ref<Message[]>([])
  const error = ref<string | null>(null)

  // Getters
  const currentSession = computed(() => {
    return sessions.value.find(s => s.id === currentSessionId.value)
  })

  const hasMessages = computed(() => messages.value.length > 0)

  // Actions
  const connect = () => {
    if (socket.value?.connected) return

    socket.value = io('http://localhost:3001', {
      transports: ['websocket'],
    })

    socket.value.on('connect', () => {
      isConnected.value = true
      error.value = null
      console.log('Connected to server')
    })

    socket.value.on('disconnect', () => {
      isConnected.value = false
      console.log('Disconnected from server')
    })

    socket.value.on('sessionCreated', (data: { sessionId: string }) => {
      currentSessionId.value = data.sessionId
      console.log('Session created:', data.sessionId)
    })

    socket.value.on('messageResponse', (response: any) => {
      isTyping.value = false
      
      const assistantMessage: Message = {
        id: Date.now().toString(),
        role: 'assistant',
        content: response.message,
        timestamp: new Date(),
        toolCalls: response.toolCalls,
        toolResults: response.toolResults,
      }
      
      messages.value.push(assistantMessage)
    })

    socket.value.on('typing', (data: { isTyping: boolean }) => {
      isTyping.value = data.isTyping
    })

    socket.value.on('error', (data: { message: string }) => {
      error.value = data.message
      isTyping.value = false
    })

    socket.value.on('sessionsData', (data: { sessions: ChatSession[] }) => {
      sessions.value = data.sessions
    })

    socket.value.on('sessionData', (data: { session: ChatSession }) => {
      if (data.session) {
        const sessionMessages = data.session.messages.map((msg: any) => ({
          id: Date.now().toString() + Math.random(),
          role: msg.role,
          content: msg.content,
          timestamp: new Date(),
        }))
        messages.value = sessionMessages
      }
    })
  }

  const disconnect = () => {
    if (socket.value) {
      socket.value.disconnect()
      socket.value = null
      isConnected.value = false
    }
  }

  const createSession = () => {
    if (!socket.value) return
    socket.value.emit('createSession')
    messages.value = []
  }

  const sendMessage = (content: string) => {
    if (!socket.value || !content.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: content.trim(),
      timestamp: new Date(),
    }

    messages.value.push(userMessage)
    error.value = null

    socket.value.emit('sendMessage', {
      sessionId: currentSessionId.value,
      message: content.trim(),
    })
  }

  const loadSession = (sessionId: string) => {
    if (!socket.value) return
    currentSessionId.value = sessionId
    socket.value.emit('getSession', { sessionId })
  }

  const deleteSession = (sessionId: string) => {
    if (!socket.value) return
    socket.value.emit('deleteSession', { sessionId })
    if (currentSessionId.value === sessionId) {
      currentSessionId.value = null
      messages.value = []
    }
  }

  const getSessions = () => {
    if (!socket.value) return
    socket.value.emit('getSessions')
  }

  const clearError = () => {
    error.value = null
  }

  const clearAllSessions = () => {
    sessions.value = []
    messages.value = []
    currentSessionId.value = null
    // 这里可以添加调用后端API清除所有会话的逻辑
  }

  return {
    // State
    socket,
    isConnected,
    isTyping,
    currentSessionId,
    sessions,
    messages,
    error,
    
    // Getters
    currentSession,
    hasMessages,
    
    // Actions
    connect,
    disconnect,
    createSession,
    sendMessage,
    loadSession,
    deleteSession,
    getSessions,
    clearError,
    clearAllSessions,
  }
})