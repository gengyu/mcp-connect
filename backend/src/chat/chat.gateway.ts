import {
  WebSocketGateway,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Socket } from 'socket.io';
import { ChatService, ChatResponse } from './chat.service';

interface ChatMessagePayload {
  sessionId?: string;
  message: string;
}

@WebSocketGateway({
  cors: {
    origin: ['http://localhost:3000', 'http://localhost:5173'],
    credentials: true,
  },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  constructor(private chatService: ChatService) {}

  handleConnection(client: Socket) {
    console.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    console.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('createSession')
  handleCreateSession(@ConnectedSocket() client: Socket) {
    const sessionId = this.chatService.createSession();
    client.emit('sessionCreated', { sessionId });
    return { sessionId };
  }

  @SubscribeMessage('sendMessage')
  async handleMessage(
    @MessageBody() data: ChatMessagePayload,
    @ConnectedSocket() client: Socket,
  ) {
    try {
      let sessionId = data.sessionId;
      
      // Create new session if none provided
      if (!sessionId) {
        sessionId = this.chatService.createSession();
        client.emit('sessionCreated', { sessionId });
      }

      // Emit typing indicator
      client.emit('typing', { sessionId, isTyping: true });

      const response: ChatResponse = await this.chatService.processMessage(
        sessionId,
        data.message,
      );

      // Stop typing indicator
      client.emit('typing', { sessionId, isTyping: false });

      // Send response
      client.emit('messageResponse', response);
      
      return response;
    } catch (error) {
      console.error('Chat message error:', error);
      client.emit('typing', { sessionId: data.sessionId, isTyping: false });
      client.emit('error', { message: error.message });
      return { error: error.message };
    }
  }

  @SubscribeMessage('getSessions')
  handleGetSessions(@ConnectedSocket() client: Socket) {
    const sessions = this.chatService.getAllSessions();
    client.emit('sessionsData', { sessions });
    return { sessions };
  }

  @SubscribeMessage('deleteSession')
  handleDeleteSession(
    @MessageBody() data: { sessionId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const success = this.chatService.deleteSession(data.sessionId);
    client.emit('sessionDeleted', { sessionId: data.sessionId, success });
    return { success };
  }

  @SubscribeMessage('getSession')
  handleGetSession(
    @MessageBody() data: { sessionId: string },
    @ConnectedSocket() client: Socket,
  ) {
    const session = this.chatService.getSession(data.sessionId);
    client.emit('sessionData', { session });
    return { session };
  }
}