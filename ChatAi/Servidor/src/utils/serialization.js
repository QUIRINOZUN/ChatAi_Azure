// Utilidades para serialización/deserialización RMI
export function serialize(data) {
  try {
    return JSON.stringify(data, (key, value) => {
      // Manejar tipos especiales para serialización
      if (value instanceof Error) {
        return {
          __type: 'Error',
          name: value.name,
          message: value.message,
          stack: value.stack
        };
      }
      if (value instanceof Date) {
        return {
          __type: 'Date',
          value: value.toISOString()
        };
      }
      return value;
    });
  } catch (error) {
    throw new Error(`Serialization failed: ${error.message}`);
  }
}

export function deserialize(data) {
  try {
    return JSON.parse(data, (key, value) => {
      // Reconstruir tipos especiales
      if (value && value.__type === 'Error') {
        const error = new Error(value.message);
        error.name = value.name;
        error.stack = value.stack;
        return error;
      }
      if (value && value.__type === 'Date') {
        return new Date(value.value);
      }
      return value;
    });
  } catch (error) {
    throw new Error(`Deserialization failed: ${error.message}`);
  }
}
