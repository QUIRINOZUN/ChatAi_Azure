import express from 'express';
import { WebSocketServer } from 'ws';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import { chatController } from './src/controllers/chatController.js';
import { errorHandler } from './src/middleware/errorHandler.js';
import { authenticate } from './src/middleware/auth.js';
import { RMIService } from './src/services/rmiService.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;
const WS_PORT = process.env.WS_PORT || 8080;

// Middleware de seguridad
app.use(helmet({
  contentSecurityPolicy: false // Para desarrollo, ajustar en producción
}));
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Servir archivos estáticos desde ChatAi/Cliente/public
app.use(express.static(path.join(__dirname, '..', 'Cliente', 'public')));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});
app.use(limiter);

// Servicio RMI
const rmiService = new RMIService();

// Routes RMI
app.post('/api/rmi/invoke', authenticate, (req, res) => {
  chatController.handleRMIRequest(req, res, rmiService);
});

// Endpoint para desbloquear la clave desde la UI en entorno de pruebas
app.post('/auth/unlock', (req, res) => {
  try {
    const { password } = req.body;
    // Contraseña simple para desbloqueo desde la UI (solo para desarrollo/pruebas)
    if (password === '123') {
      return res.json({ success: true, apiKey: process.env.API_KEY });
    }

    return res.status(401).json({ success: false, error: 'Invalid password' });
  } catch (err) {
    return res.status(500).json({ success: false, error: 'Server error' });
  }
});

// Admin: ver estado de streams (protegido)
app.get('/admin/streams', authenticate, (req, res) => {
  try {
    const status = {
      currentStreams: rmiService.currentStreams || 0,
      queueLength: rmiService.streamQueue ? rmiService.streamQueue.length : 0,
      queuedClients: (rmiService.streamQueue || []).map((q) => q.clientId)
    };
    res.json({ success: true, status });
  } catch (err) {
    res.status(500).json({ success: false, error: 'Unable to fetch streams status' });
  }
});

// Servir la interfaz web desde ChatAi/Cliente/views
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'Cliente', 'views', 'index.html'));
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    service: 'Azure OpenAI RMI Service',
    timestamp: new Date().toISOString()
  });
});

// WebSocket Server para interfaz en tiempo real
const wss = new WebSocketServer({ port: WS_PORT });

wss.on('connection', (ws) => {
  console.log('\nCliente WebSocket conectado desde interfaz web');
  
  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      rmiService.handleWebSocketMessage(ws, data);
    } catch (error) {
      ws.send(JSON.stringify({ 
        error: 'Error parsing message',
        details: error.message 
      }));
    }
  });

  ws.on('close', () => {
    console.log('\nCliente WebSocket desconectado');
  });
});

// Middleware de errores
app.use(errorHandler);

app.listen(PORT, () => {
  console.log('\nServidor RMI ejecutándose en puerto ' + PORT);
  console.log('Interfaz web: http://localhost:' + PORT);
  console.log('WebSocket Server ejecutándose en puerto ' + WS_PORT);
  console.log('Health check: http://localhost:' + PORT + '/health');
});
