import { WebSocket } from 'ws';
import { v4 as uuidv4 } from 'uuid';

export class SimpleClient {
  constructor(serverUrl, apiKey, wsUrl = 'ws://localhost:8080') {
    this.serverUrl = serverUrl;
    this.apiKey = apiKey;
    this.wsUrl = wsUrl;
    this.clientId = uuidv4();
    this.ws = null;
  }

  async connectWebSocket() {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(this.wsUrl);
      
      this.ws.on('open', () => {
        console.log('🔗 WebSocket conectado');
        this.ws.send(JSON.stringify({
          type: 'register',
          clientId: this.clientId
        }));
        resolve();
      });

      this.ws.on('message', (data) => {
        const message = JSON.parse(data);
        this.handleWebSocketMessage(message);
      });

      this.ws.on('error', reject);
    });
  }

  handleWebSocketMessage(message) {
    console.log('📨 Callback:', message.type);
    
    switch (message.type) {
      case 'stream_chunk':
        process.stdout.write(message.content);
        break;
      case 'stream_complete':
        console.log('\n✅ Stream completado');
        break;
      case 'stream_error':
        console.error('\n❌ Error en stream:', message.error);
        break;
    }
  }

  async invokeRemoteMethod(method, params = {}) {
    const response = await fetch(`${this.serverUrl}/api/rmi/invoke`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': this.apiKey
      },
      body: JSON.stringify({
        method,
        params,
        clientId: this.clientId
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }

    return await response.json();
  }

  async chat(messages) {
    return await this.invokeRemoteMethod('chat', { messages });
  }

  async streamChat(messages) {
    return await this.invokeRemoteMethod('streamChat', { 
      messages,
      callbackUrl: `ws://localhost:8080`
    });
  }
}
