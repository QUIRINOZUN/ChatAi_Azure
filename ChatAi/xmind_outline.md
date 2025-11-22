# ChatAi - RMI Service (Express + Azure OpenAI)

## Estructura del proyecto
- ChatAi
  - Cliente
    - public
      - js
        - app.js
      - css
        - style.css
    - views
      - index.html
  - Servidor
    - server.js
    - src
      - config
        - azureConfig.js
      - controllers
        - chatController.js
      - services
        - openAIService.js
        - rmiService.js
      - clients
        - rmiClient.js
        - simpleClient.js
      - middleware
        - auth.js
        - errorHandler.js
      - utils
        - serialization.js
        - validation.js
      - examples
        - basicExample.js
        - streamingExample.js
    - srcclients
      - rmiClient.js
      - simpleClient.js
- package.json

## Archivos clave
- server.js
- src/config/azureConfig.js
- src/services/openAIService.js
- src/services/rmiService.js
- src/controllers/chatController.js
- src/utils/serialization.js
- src/middleware/auth.js
- Cliente/public/js/app.js

## Dependencias
- express
- openai
- dotenv
- ws
- cors
- helmet
- express-rate-limit
- uuid

## Endpoints principales
- POST /api/rmi/invoke
- POST /auth/unlock
- GET /admin/streams
- GET /health

## Azure OpenAI
- Config: endpoint, apiKey, apiVersion, deployment, modelName
- Operaciones: basicCompletion, streamingCompletion
- Respuesta: choices, usage, stream iterable

## Métodos RMI
- chat
- streamChat
- getChatHistory

## Serialización
- serialize: Error -> {__type: 'Error', name, message, stack}
- serialize: Date -> {__type: 'Date', value}
- deserialize: reconstrucción de Error y Date
- RMIService.serializeError: {name, message, stack}

## Concurrencia
- streamLimit = 2
- currentStreams contador
- streamQueue FIFO
- enqueueStream / processStreamInBackground

## Manejo de errores
- OpenAIService captura y relanza errores
- invokeRemoteMethod serializa errores
- errorHandler global maneja SyntaxError y RMIError
- stream_error enviado por WebSocket en streaming

## Seguridad simple
- Middleware `authenticate` usando header `x-api-key`
- `/auth/unlock` (dev) devuelve API_KEY con password '123'
- CORS habilitado
- Helmet y rate-limit
- Validación de payload en `validation.js`

## Callbacks WebSocket
- Registro: {type: 'register', clientId}
- Callbacks: stream_chunk, stream_complete, stream_error
- sendCallback(clientId, data) -> envia JSON al ws registrado

## Consumo por clientes
- Cliente web: WebSocket + fetch a /api/rmi/invoke con x-api-key
- Cliente Node: rmiClient usa ws y fetch con X-API-Key

## Flujo end-to-end
- Cliente registra WS
- Cliente POST /api/rmi/invoke (method, params, clientId)
- authenticate -> controller valida -> rmiService.invokeRemoteMethod
- chat -> basicCompletion -> respuesta HTTP
- streamChat -> enqueue/process -> callbacks WS por chunks

## Recomendaciones (breve)
- No usar `/auth/unlock` en producción
- Persistir la cola para tolerancia a reinicios
- Evitar imprimir valores sensibles en logs
- Considerar sistema de colas distribuido para escala
