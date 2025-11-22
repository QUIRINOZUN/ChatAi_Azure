import { OpenAIService } from './openAIService.js';
import { serialize, deserialize } from '../utils/serialization.js';
import { validateRMIMessage } from '../utils/validation.js';

export class RMIService {
  constructor() {
    this.openAIService = new OpenAIService();
    this.activeConnections = new Map();
    this.pendingRequests = new Map();
    // Control simple de concurrencia para streams
    this.streamLimit = 2; // límite solicitado
    this.currentStreams = 0;
    this.streamQueue = []; // cola de {messages, options, clientId, callbackUrl}
  }

  // Método remoto principal - estilo RMI
  async invokeRemoteMethod(methodName, params, clientId = null) {
    try {
      console.log('\nInvocando método remoto: ' + methodName, { clientId });

      switch (methodName) {
        case 'chat':
          return await this.handleChatMethod(params, clientId);
        
        case 'streamChat':
          return await this.handleStreamChatMethod(params, clientId);
        
        case 'getChatHistory':
          return await this.handleGetHistoryMethod(params, clientId);
        
        default:
          throw new Error(`Método remoto no encontrado: ${methodName}`);
      }
    } catch (error) {
      console.error('\nError en invocación remota:', error);
      throw this.serializeError(error);
    }
  }

  async handleChatMethod(params, clientId) {
    const { messages, options = {} } = params;
    
    if (!messages || !Array.isArray(messages)) {
      throw new Error('Parámetro "messages" es requerido y debe ser un array');
    }

    // Procesamiento concurrente seguro
    const response = await this.openAIService.basicCompletion(messages, options);
    
    return {
      success: true,
      result: {
        content: response.choices[0].message.content,
        usage: response.usage,
        timestamp: new Date().toISOString()
      },
      clientId
    };
  }

  async handleStreamChatMethod(params, clientId) {
    const { messages, options = {}, callbackUrl } = params;
    // Encolar o procesar según límite de concurrencia
    const queued = this.enqueueStream(messages, options, clientId, callbackUrl);

    return queued ? {
      success: true,
      message: 'Procesamiento en cola (se iniciará cuando haya capacidad)',
      clientId,
      callbackUrl
    } : {
      success: true,
      message: 'Procesamiento de stream iniciado',
      clientId,
      callbackUrl
    };
  }

  async handleGetHistoryMethod(params, clientId) {
    // Simulación de historial - en producción usarías una base de datos
    return {
      success: true,
      history: [],
      clientId
    };
  }

  async processStreamInBackground(messages, options, clientId, callbackUrl) {
    try {
      const stream = await this.openAIService.streamingCompletion(messages, options);
      let fullContent = '';

      for await (const part of stream) {
        const content = part.choices[0]?.delta?.content || '';
        fullContent += content;

        // Callback por WebSocket
        this.sendCallback(clientId, {
          type: 'stream_chunk',
          content: content,
          clientId
        });
      }

      // Callback final
      this.sendCallback(clientId, {
        type: 'stream_complete',
        content: fullContent,
        clientId
      });

    } catch (error) {
      this.sendCallback(clientId, {
        type: 'stream_error',
        error: error.message,
        clientId
      });
    } finally {
      // Liberar slot y procesar siguiente en cola
      try {
        this.currentStreams = Math.max(0, this.currentStreams - 1);
        if (this.streamQueue.length > 0) {
          const next = this.streamQueue.shift();
          // iniciar siguiente stream en background (no await para no bloquear)
          this.currentStreams += 1;
          this.processStreamInBackground(next.messages, next.options, next.clientId, next.callbackUrl).catch(err => {
            console.error('Error procesando stream encolaado:', err);
          });
        }
      } catch (e) {
        console.error('Error al procesar la cola de streams:', e);
      }
    }
  }

  enqueueStream(messages, options, clientId, callbackUrl) {
    if (this.currentStreams < this.streamLimit) {
      // iniciar inmediatamente
      this.currentStreams += 1;
      this.processStreamInBackground(messages, options, clientId, callbackUrl).catch(err => {
        console.error('Error en stream inmediato:', err);
      });
      return false; // no queued
    }

    // encolar
    this.streamQueue.push({ messages, options, clientId, callbackUrl });
    return true; // queued
  }

  sendCallback(clientId, data) {
    const connection = this.activeConnections.get(clientId);
    if (connection && connection.readyState === 1) {
      connection.send(JSON.stringify(data));
    }
  }

  handleWebSocketMessage(ws, data) {
    const { type, clientId } = data;

    switch (type) {
      case 'register':
        this.activeConnections.set(clientId, ws);
        ws.send(JSON.stringify({ 
          type: 'registered', 
          clientId 
        }));
        break;
      
      case 'ping':
        ws.send(JSON.stringify({ 
          type: 'pong', 
          timestamp: new Date().toISOString() 
        }));
        break;
      
      default:
        ws.send(JSON.stringify({ 
          error: 'Tipo de mensaje no soportado' 
        }));
    }
  }

  serializeError(error) {
    return {
      name: error.name,
      message: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    };
  }
}
