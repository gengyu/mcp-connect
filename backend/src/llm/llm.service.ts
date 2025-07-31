import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';

export interface LlmMessage {
  role: 'system' | 'user' | 'assistant' | 'tool';
  content: string;
  tool_call_id?: string;
  tool_calls?: ToolCall[];
}

export interface ToolCall {
  id: string;
  type: 'function';
  function: {
    name: string;
    arguments: string;
  };
}

export interface McpTool {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: any;
  };
}

@Injectable()
export class LlmService {
  private readonly apiKey: string;
  private readonly baseUrl: string;

  constructor(private configService: ConfigService) {
    this.apiKey = this.configService.get<string>('OPENAI_API_KEY') || '';
    this.baseUrl = 'https://api.openai.com/v1';
  }

  async callLlm(
    messages: LlmMessage[],
    tools?: McpTool[],
    model: string = 'gpt-4-turbo-preview'
  ): Promise<any> {
    try {
      const payload: any = {
        model,
        messages,
        temperature: 0.7,
        max_tokens: 4000,
      };

      if (tools && tools.length > 0) {
        payload.tools = tools;
        payload.tool_choice = 'auto';
      }

      const response = await axios.post(
        `${this.baseUrl}/chat/completions`,
        payload,
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      return response.data;
    } catch (error) {
      console.error('LLM API Error:', error.response?.data || error.message);
      throw new Error(`LLM API call failed: ${error.message}`);
    }
  }

  async processUserRequest(
    userInput: string,
    availableTools: McpTool[],
    conversationHistory: LlmMessage[] = []
  ): Promise<any> {
    const systemMessage: LlmMessage = {
      role: 'system',
      content: `You are an AI assistant that helps users by executing tasks using available tools. 
      You have access to the following MCP tools: ${availableTools.map(t => t.function.name).join(', ')}.
      
      When a user requests something, analyze what tools you need to use and call them appropriately.
      Always provide helpful responses and execute the requested tasks step by step.
      
      If you need to use multiple tools in sequence, call them one at a time and wait for results before proceeding.`
    };

    const userMessage: LlmMessage = {
      role: 'user',
      content: userInput
    };

    const messages = [systemMessage, ...conversationHistory, userMessage];

    return await this.callLlm(messages, availableTools);
  }
}