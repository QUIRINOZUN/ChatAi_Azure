import { WebSocket } from 'ws';
import { v4 as uuidv4 } from 'uuid';

export class RMIClient {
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
        console.log('\nWebSocket conectado');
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
    console.log('\nCallback:', message.type);
    
    switch (message.type) {
      case 'stream_chunk':
        process.stdout.write(message.content);
        break;
      case 'stream_complete':
        console.log('\nStream completado');
        break;
      case 'stream_error':
        console.error('\nError en stream:', message.error);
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

// Ejemplo de uso
async function main() {
  const client = new RMIClient(
    'http://localhost:3000',
    'tu_api_key_secreta_para_clientes'
  );

  try {
    console.log('\nIniciando cliente RMI...');
    await client.connectWebSocket();
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Chat normal
    console.log('\nProbando chat normal...');
    const result = await client.chat([
      { role: "user", content: "Hola! Explícame qué es RMI" }
    ]);
    
    if (result.success) {
      console.log('\nRespuesta:', result.result.content);
    }

    // Stream
    console.log('\nProbando stream...');
    await client.streamChat([
      { role: "user", content: "Explica Node.js brevemente" }
    ]);
    
    await new Promise(resolve => setTimeout(resolve, 10000));
    console.log('\nDemo completado');

  } catch (error) {
    console.error('❌ Error:', error);
  }
}

// Solo ejecutar si es el archivo principal
if (import.meta.url === `file://${process.argv[1]}`) {
  main();
}
