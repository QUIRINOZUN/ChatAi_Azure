import { validateRMIMessage } from '../utils/validation.js';

export class ChatController {
  async handleRMIRequest(req, res, rmiService) {
    try {
      const { method, params, clientId } = req.body;

      // Validación de entrada
      const validation = validateRMIMessage(req.body);
      if (!validation.isValid) {
        return res.status(400).json({
          success: false,
          error: 'Invalid RMI message',
          details: validation.errors
        });
      }

      console.log('\nRMI Request: ' + method + ' from ' + (clientId || 'unknown'));

      // Ejecución del método remoto
      const result = await rmiService.invokeRemoteMethod(
        method, 
        params, 
        clientId
      );

      // Respuesta serializada
      res.json({
        success: true,
        result,
        timestamp: new Date().toISOString()
      });

    } catch (error) {
      console.error('\nError en controlador RMI:', error);
      
      res.status(500).json({
        success: false,
        error: 'Remote method invocation failed',
        details: error.message,
        timestamp: new Date().toISOString()
      });
    }
  }
}

export const chatController = new ChatController();
