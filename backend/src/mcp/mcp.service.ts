import { Injectable, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { McpTool } from '../llm/llm.service';

export interface McpConfig {
  name: string;
  command: string;
  args?: string[];
  env?: Record<string, string>;
  status?: 'running' | 'stopped' | 'paused';
}

export interface ToolExecutionResult {
  success: boolean;
  result?: any;
  error?: string;
}

@Injectable()
export class McpService implements OnModuleInit {
  private clients: Map<string, Client> = new Map();
  private clientStatuses: Map<string, 'running' | 'stopped' | 'paused'> = new Map();
  private availableTools: McpTool[] = [];
  private mcpConfigs: McpConfig[] = [];

  constructor(private configService: ConfigService) {
    // Default MCP configurations
    this.mcpConfigs = [
      {
        name: 'filesystem',
        command: 'npx',
        args: ['-y', '@modelcontextprotocol/server-filesystem', process.env.HOME || '/Users'],
      },
      {
        name: 'browser-use',
        command: 'npx',
        args: ['-y', 'browser-use-mcp'],
        env: {
          BROWSER_USE_API_KEY: this.configService.get('BROWSER_USE_API_KEY') || 'placeholder'
        }
      },
    ];
  }

  async onModuleInit() {
    await this.initializeMcpClients();
  }

  private async initializeMcpClients() {
    for (const config of this.mcpConfigs) {
      try {
        const transport = new StdioClientTransport({
          command: config.command,
          args: config.args || [],
          env: config.env,
        });

        const client = new Client({
          name: `mcp-connect-${config.name}`,
          version: '1.0.0',
        });

        await client.connect(transport);
        this.clients.set(config.name, client);
        this.clientStatuses.set(config.name, 'running');

        // Get available tools from this client
        const toolsResponse = await client.listTools();
        const clientTools: McpTool[] = toolsResponse.tools.map(tool => ({
          type: 'function',
          function: {
            name: `${config.name}_${tool.name}`,
            description: tool.description || '',
            parameters: tool.inputSchema || {},
          },
        }));

        this.availableTools.push(...clientTools);
        console.log(`Initialized MCP client: ${config.name} with ${clientTools.length} tools`);
      } catch (error) {
        console.error(`Failed to initialize MCP client ${config.name}:`, error.message);
      }
    }
  }

  getAvailableTools(): McpTool[] {
    return this.availableTools;
  }

  async executeTool(toolName: string, parameters: any): Promise<ToolExecutionResult> {
    try {
      // Parse tool name to get client and actual tool name
      const [clientName, ...actualToolName] = toolName.split('_');
      const client = this.clients.get(clientName);

      if (!client) {
        return {
          success: false,
          error: `MCP client '${clientName}' not found`,
        };
      }

      const result = await client.callTool({
        name: actualToolName.join('_'),
        arguments: parameters,
      });

      return {
        success: true,
        result: result.content,
      };
    } catch (error) {
      console.error(`Tool execution error for ${toolName}:`, error.message);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async addMcpClient(config: McpConfig): Promise<boolean> {
    try {
      if (this.clients.has(config.name)) {
        throw new Error(`MCP client '${config.name}' already exists`);
      }

      const transport = new StdioClientTransport({
        command: config.command,
        args: config.args || [],
        env: config.env,
      });

      const client = new Client({
        name: `mcp-connect-${config.name}`,
        version: '1.0.0',
      });

      await client.connect(transport);
      this.clients.set(config.name, client);
      this.mcpConfigs.push(config);

      // Update available tools
      const toolsResponse = await client.listTools();
      const clientTools: McpTool[] = toolsResponse.tools.map(tool => ({
        type: 'function',
        function: {
          name: `${config.name}_${tool.name}`,
          description: tool.description || '',
          parameters: tool.inputSchema || {},
        },
      }));

      this.availableTools.push(...clientTools);
      return true;
    } catch (error) {
      console.error(`Failed to add MCP client ${config.name}:`, error.message);
      return false;
    }
  }

  async removeMcpClient(name: string): Promise<boolean> {
    try {
      const client = this.clients.get(name);
      if (client) {
        await client.close();
        this.clients.delete(name);
        
        // Remove tools from this client
        this.availableTools = this.availableTools.filter(
          tool => !tool.function.name.startsWith(`${name}_`)
        );
        
        // Remove from configs
        this.mcpConfigs = this.mcpConfigs.filter(config => config.name !== name);
        return true;
      }
      return false;
    } catch (error) {
      console.error(`Failed to remove MCP client ${name}:`, error.message);
      return false;
    }
  }

  getMcpConfigs(): McpConfig[] {
    return this.mcpConfigs.map(config => ({
      ...config,
      status: this.clientStatuses.get(config.name) || 'stopped'
    }));
  }

  async pauseClient(name: string): Promise<boolean> {
    try {
      const client = this.clients.get(name);
      if (client && this.clientStatuses.get(name) === 'running') {
        // 暂停客户端（这里可以实现具体的暂停逻辑）
        this.clientStatuses.set(name, 'paused');
        console.log(`MCP client ${name} paused`);
        return true;
      }
      return false;
    } catch (error) {
      console.error(`Failed to pause MCP client ${name}:`, error.message);
      return false;
    }
  }

  async resumeClient(name: string): Promise<boolean> {
    try {
      const client = this.clients.get(name);
      if (client && this.clientStatuses.get(name) === 'paused') {
        // 恢复客户端
        this.clientStatuses.set(name, 'running');
        console.log(`MCP client ${name} resumed`);
        return true;
      }
      return false;
    } catch (error) {
      console.error(`Failed to resume MCP client ${name}:`, error.message);
      return false;
    }
  }

  async restartClient(name: string): Promise<boolean> {
    try {
      // 先移除客户端
      await this.removeMcpClient(name);
      
      // 找到配置并重新添加
      const config = this.mcpConfigs.find(c => c.name === name);
      if (config) {
        return await this.addMcpClient(config);
      }
      
      return false;
    } catch (error) {
      console.error(`Failed to restart MCP client ${name}:`, error.message);
      return false;
    }
  }

  getClientStatus(name: string): 'running' | 'stopped' | 'paused' {
    return this.clientStatuses.get(name) || 'stopped';
  }

  async updateClientConfig(name: string, newConfig: Partial<McpConfig>): Promise<boolean> {
    try {
      const configIndex = this.mcpConfigs.findIndex(c => c.name === name);
      if (configIndex !== -1) {
        // 更新配置
        this.mcpConfigs[configIndex] = { ...this.mcpConfigs[configIndex], ...newConfig };
        
        // 如果客户端正在运行，重启以应用新配置
        if (this.clientStatuses.get(name) === 'running') {
          await this.restartClient(name);
        }
        
        return true;
      }
      return false;
    } catch (error) {
      console.error(`Failed to update MCP client config ${name}:`, error.message);
      return false;
    }
  }
}