import { Controller, Post, Body } from '@nestjs/common';
import { LlmService, LlmMessage, McpTool } from './llm.service';

export class ProcessRequestDto {
  userInput: string;
  availableTools: McpTool[];
  conversationHistory?: LlmMessage[];
}

@Controller('llm')
export class LlmController {
  constructor(private readonly llmService: LlmService) {}

  @Post('process')
  async processRequest(@Body() dto: ProcessRequestDto) {
    return await this.llmService.processUserRequest(
      dto.userInput,
      dto.availableTools,
      dto.conversationHistory
    );
  }

  @Post('call')
  async callLlm(@Body() body: { messages: LlmMessage[]; tools?: McpTool[]; model?: string }) {
    return await this.llmService.callLlm(
      body.messages,
      body.tools,
      body.model
    );
  }
}