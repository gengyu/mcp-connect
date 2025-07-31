import { Module } from '@nestjs/common';
import { ChatGateway } from './chat.gateway';
import { ChatService } from './chat.service';
import { LlmModule } from '../llm/llm.module';
import { McpModule } from '../mcp/mcp.module';

@Module({
  imports: [LlmModule, McpModule],
  providers: [ChatGateway, ChatService],
})
export class ChatModule {}