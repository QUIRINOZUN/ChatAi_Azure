export function errorHandler(err, req, res, next) {
  console.error('🚨 Error no manejado:', err);

  // Error de serialización/deserialización
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: 'Invalid JSON in request body'
    });
  }

  // Error de RMI
  if (err.name === 'RMIError') {
    return res.status(500).json({
      success: false,
      error: 'Remote Method Invocation Error',
      details: err.message
    });
  }

  // Error genérico
  res.status(500).json({
    success: false,
    error: 'Internal Server Error',
    timestamp: new Date().toISOString()
  });
}
