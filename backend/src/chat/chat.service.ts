import { Injectable } from '@nestjs/common';
import { LlmService, LlmMessage, ToolCall } from '../llm/llm.service';
import { McpService } from '../mcp/mcp.service';
import { v4 as uuidv4 } from 'uuid';

export interface ChatSession {
  id: string;
  messages: LlmMessage[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatResponse {
  sessionId: string;
  message: string;
  toolCalls?: ToolCall[];
  toolResults?: any[];
  isComplete: boolean;
}

@Injectable()
export class ChatService {
  private sessions: Map<string, ChatSession> = new Map();

  constructor(
    private llmService: LlmService,
    private mcpService: McpService,
  ) {}

  createSession(): string {
    const sessionId = uuidv4();
    const session: ChatSession = {
      id: sessionId,
      messages: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.sessions.set(sessionId, session);
    return sessionId;
  }

  getSession(sessionId: string): ChatSession | undefined {
    return this.sessions.get(sessionId);
  }

  async processMessage(sessionId: string, userMessage: string): Promise<ChatResponse> {
    const session = this.getSession(sessionId);
    if (!session) {
      throw new Error('Session not found');
    }

    // Add user message to session
    const userMsg: LlmMessage = {
      role: 'user',
      content: userMessage,
    };
    session.messages.push(userMsg);

    // Get available MCP tools
    const availableTools = this.mcpService.getAvailableTools();

    // Call LLM with current conversation and available tools
    const llmResponse = await this.llmService.callLlm(
      session.messages,
      availableTools
    );

    const assistantMessage = llmResponse.choices[0].message;
    session.messages.push(assistantMessage);

    let toolResults: any[] = [];
    let isComplete = true;

    // Execute tool calls if any
    if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
      isComplete = false;
      
      for (const toolCall of assistantMessage.tool_calls) {
        try {
          const parameters = JSON.parse(toolCall.function.arguments);
          const result = await this.mcpService.executeTool(
            toolCall.function.name,
            parameters
          );
          
          toolResults.push({
            toolCallId: toolCall.id,
            toolName: toolCall.function.name,
            result: result,
          });

          // Add tool result message to conversation
          const toolResultMessage: LlmMessage = {
            role: 'tool',
            content: JSON.stringify(result),
            tool_call_id: toolCall.id,
          };
          session.messages.push(toolResultMessage);
        } catch (error) {
          console.error('Tool execution error:', error);
          const errorMessage: LlmMessage = {
            role: 'tool',
            content: JSON.stringify({ error: error.message }),
            tool_call_id: toolCall.id,
          };
          session.messages.push(errorMessage);
        }
      }

      // Call LLM again with tool results to get final response
      const finalResponse = await this.llmService.callLlm(
        session.messages,
        availableTools
      );

      const finalMessage = finalResponse.choices[0].message;
      session.messages.push(finalMessage);
      
      session.updatedAt = new Date();
      
      return {
        sessionId,
        message: finalMessage.content,
        toolCalls: assistantMessage.tool_calls,
        toolResults,
        isComplete: true,
      };
    }

    session.updatedAt = new Date();

    return {
      sessionId,
      message: assistantMessage.content,
      toolCalls: assistantMessage.tool_calls,
      toolResults,
      isComplete,
    };
  }

  getAllSessions(): ChatSession[] {
    return Array.from(this.sessions.values());
  }

  deleteSession(sessionId: string): boolean {
    return this.sessions.delete(sessionId);
  }

  clearAllSessions(): void {
    this.sessions.clear();
  }
}