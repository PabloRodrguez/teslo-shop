import { OnGatewayConnection, OnGatewayDisconnect, SubscribeMessage, WebSocketGateway, WebSocketServer } from '@nestjs/websockets';
import { MessageWsService } from './message-ws.service';
import { Socket, Server} from 'socket.io';
import { NewMessageDto } from './dto/new-message.dto';
import { JwtService } from '@nestjs/jwt';
import { JwtPayload } from 'src/auth/interface/jwt-payload.interface';


@WebSocketGateway({cors: true})
export class MessageWsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() wss:Server
  constructor( 
    private readonly messageWsService: MessageWsService,
    private readonly jwtService: JwtService
  ) {
    
  }
  async handleConnection(client: Socket) {
   // console.log('Cliente conectado',client.id);
   const token = client.handshake.headers['authentication'] as string;
  // console.log({token});
   let payload: JwtPayload
   try {
    payload = this.jwtService.verify(token)
    await this.messageWsService.registerClient(client, payload.id);
   } catch (error) {
    client.disconnect();
    return;
   }
    
    
    this.wss.emit('clients-updated',this.messageWsService.getConnectedClients());
  }
  handleDisconnect(client: Socket) {
    this.messageWsService.removeClient(client.id);
    this.wss.emit('clients-updated',this.messageWsService.getConnectedClients());
  }
  @SubscribeMessage('message-from-client')
  handleMessageFromClient(client: Socket, payload: NewMessageDto){
    /*client.emit('message-from-server',{
      fullName: 'Soy el server',
      message: `Tu mensaje fue: ${payload.message}`
    })
    client.broadcast.emit('message-from-server',{
      fullName: 'Soy el server',
      message: `Tu mensaje fue: ${payload.message}`
    })*/
     this.wss.emit('message-from-server',{
      fullName: this.messageWsService.getUserFullName(client.id),
      message: payload.message || 'no-message'
     })   
  }


}
