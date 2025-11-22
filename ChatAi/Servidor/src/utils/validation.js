export function validateRMIMessage(message) {
  const errors = [];

  if (!message.method || typeof message.method !== 'string') {
    errors.push('Field "method" is required and must be a string');
  }

  if (!message.params || typeof message.params !== 'object') {
    errors.push('Field "params" is required and must be an object');
  }

  if (message.clientId && typeof message.clientId !== 'string') {
    errors.push('Field "clientId" must be a string if provided');
  }

  // Validar métodos permitidos
  const allowedMethods = ['chat', 'streamChat', 'getChatHistory'];
  if (!allowedMethods.includes(message.method)) {
    errors.push(`Method "${message.method}" is not allowed. Allowed: ${allowedMethods.join(', ')}`);
  }

  return {
    isValid: errors.length === 0,
    errors
  };
}
