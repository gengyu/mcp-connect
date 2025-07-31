import { Controller, Get, Post, Delete, Body, Param, Put } from '@nestjs/common';
import { McpService, McpConfig, ToolExecutionResult } from './mcp.service';
import { McpTool } from '../llm/llm.service';

export class ExecuteToolDto {
  toolName: string;
  parameters: any;
}

export class AddClientDto {
  name: string;
  command: string;
  args?: string[];
  env?: Record<string, string>;
}

@Controller('mcp')
export class McpController {
  constructor(private readonly mcpService: McpService) {}

  @Get('tools')
  getAvailableTools(): McpTool[] {
    return this.mcpService.getAvailableTools();
  }

  @Post('execute')
  async executeTool(@Body() dto: ExecuteToolDto): Promise<ToolExecutionResult> {
    return await this.mcpService.executeTool(dto.toolName, dto.parameters);
  }

  @Get('clients')
  getMcpConfigs(): McpConfig[] {
    return this.mcpService.getMcpConfigs();
  }

  @Post('clients')
  async addMcpClient(@Body() dto: AddClientDto): Promise<{ success: boolean }> {
    const success = await this.mcpService.addMcpClient(dto);
    return { success };
  }

  @Delete('clients/:name')
  async removeMcpClient(@Param('name') name: string): Promise<{ success: boolean }> {
    const success = await this.mcpService.removeMcpClient(name);
    return { success };
  }

  @Post('clients/:name/pause')
  async pauseClient(@Param('name') name: string): Promise<{ success: boolean }> {
    const success = await this.mcpService.pauseClient(name);
    return { success };
  }

  @Post('clients/:name/resume')
  async resumeClient(@Param('name') name: string): Promise<{ success: boolean }> {
    const success = await this.mcpService.resumeClient(name);
    return { success };
  }

  @Post('clients/:name/restart')
  async restartClient(@Param('name') name: string): Promise<{ success: boolean }> {
    const success = await this.mcpService.restartClient(name);
    return { success };
  }

  @Get('clients/:name/status')
  getClientStatus(@Param('name') name: string): { status: string } {
    const status = this.mcpService.getClientStatus(name);
    return { status };
  }

  @Put('clients/:name/config')
  async updateClientConfig(
    @Param('name') name: string,
    @Body() config: Partial<McpConfig>
  ): Promise<{ success: boolean }> {
    const success = await this.mcpService.updateClientConfig(name, config);
    return { success };
  }
}