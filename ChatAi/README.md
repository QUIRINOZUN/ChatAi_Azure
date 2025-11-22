# ChatAi - Servidor RMI con Azure OpenAI

Resumen rápido

Este proyecto implementa un microservicio RMI-style que expone métodos de chat sobre HTTP (Express) y utiliza callbacks por WebSocket para streaming (Azure OpenAI). Contiene autenticación simple mediante `x-api-key` y un control básico de concurrencia para streams.

Requisitos mínimos

- Node.js (v16+ recomendado)
- Variables de entorno configuradas en un archivo `.env` en la raíz del workspace `c:\proyectos\AZURE\.env`

Variables importantes (.env)

- `AZURE_OPENAI_ENDPOINT` - endpoint de tu recurso Azure OpenAI
- `AZURE_OPENAI_API_KEY` - clave de API
- `AZURE_OPENAI_API_VERSION` - versión de la API (ej. `2024-04-01-preview`)
- `AZURE_OPENAI_DEPLOYMENT_NAME` - nombre del deployment o deployment id
- `AZURE_OPENAI_MODEL_NAME` - nombre del modelo (ej. `gpt-35-turbo`)
- `API_KEY` - clave simple que deben enviar los clientes en el header `x-api-key`
- `PORT` - puerto HTTP (por defecto `3000`)
- `WS_PORT` - puerto WebSocket (por defecto `8080`)

Habilitar la autenticación (ya aplicada)

El middleware de autenticación ya está activo en `Servidor/src/middleware/auth.js`. Asegúrate de definir `API_KEY` en el archivo `.env`. Los clientes deben enviar el header `x-api-key: <API_KEY>` en las solicitudes a `/api/rmi/invoke`.

Ejemplo de .env (no compartas claves reales):

```
API_KEY=clave_segura_app_123
AZURE_OPENAI_ENDPOINT=https://mi-endpoint.openai.azure.com/
AZURE_OPENAI_API_KEY=MI_API_KEY
AZURE_OPENAI_API_VERSION=2024-04-01-preview
AZURE_OPENAI_DEPLOYMENT_NAME=gpt-35-turbo
AZURE_OPENAI_MODEL_NAME=gpt-35-turbo
PORT=3000
WS_PORT=8080
NODE_ENV=development
```

Cómo usar la ruta RMI (`/api/rmi/invoke`)

- Endpoint: `POST http://localhost:3000/api/rmi/invoke`
- Header requerido: `x-api-key: <API_KEY>`
- Body JSON esperado: `{ "method": "<method>", "params": {...}, "clientId": "<id opcional>" }`

Métodos permitidos (según `src/utils/validation.js`): `chat`, `streamChat`, `getChatHistory`.

Ejemplo de llamada `chat` (curl):

```bash
curl -X POST "http://localhost:3000/api/rmi/invoke" \
  -H "Content-Type: application/json" \
  -H "x-api-key: clave_segura_app_123" \
  -d '{
    "method": "chat",
    "params": {
      "messages": [
        { "role": "user", "content": "Hola, ¿puedes presentarte?" }
      ]
    },
    "clientId": "cliente_123"
  }'
```

Ejemplo de llamada `streamChat` (iniciar streaming con callback por WebSocket):

1. Conectar por WebSocket al puerto configurado (ej. `ws://localhost:8080`) y enviar registro:

```json
{ "type": "register", "clientId": "cliente_123" }
```

2. Hacer la petición HTTP POST:

```bash
curl -X POST "http://localhost:3000/api/rmi/invoke" \
  -H "Content-Type: application/json" \
  -H "x-api-key: clave_segura_app_123" \
  -d '{
    "method": "streamChat",
    "params": {
      "messages": [
        { "role": "user", "content": "Haz un resumen de la Segunda Guerra Mundial." }
      ],
      "callbackUrl": "ws://localhost:8080"
    },
    "clientId": "cliente_123"
  }'
```

3. El servidor enviará mensajes por WebSocket con tipos: `stream_chunk`, `stream_complete`, `stream_error`.

Control de concurrencia para streams

- El servicio implementa un límite simple de 2 streams concurrentes. Si se excede, las solicitudes adicionales se encolan y se procesan cuando haya capacidad.

Notas de seguridad y producción

- En producción, asegúrate de:
  - Usar HTTPS/WSS y certificados válidos.
  - Ajustar `helmet` y políticas CSP.
  - Rotar y proteger `AZURE_OPENAI_API_KEY` y `API_KEY`.
  - Considerar autenticación más fuerte (OAuth, JWT) si es necesario.

Soporte y pruebas

- Para pruebas locales: `node Servidor/server.js` (o usar `npm start` si está configurado).
- Revisar `GET /health` para comprobar estado.

---

Si quieres, puedo también:
- Añadir logs más detallados cuando una petición queda en cola.
- Implementar un endpoint para inspeccionar la cola/estado de streams (solo admin).
- Integrar persistencia de historial si el docente requiere almacenamiento.

*** Fin README
