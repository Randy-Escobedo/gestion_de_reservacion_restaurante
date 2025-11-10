import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { Server } from 'socket.io';

@WebSocketGateway({ cors: { origin: process.env.CORS_ORIGIN || '*' }, path: '/api/socket.io' })
export class WsGateway {
  @WebSocketServer()
  server!: Server;
}

