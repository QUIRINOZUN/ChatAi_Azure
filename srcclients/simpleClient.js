async function simpleTest() {
  try {
    console.log('🚀 Probando cliente simple...');
    
    const response = await fetch('http://localhost:3000/api/rmi/invoke', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-Key': 'tu_api_key_secreta_para_clientes'
      },
      body: JSON.stringify({
        method: 'chat',
        params: {
          messages: [
            { role: "user", content: "Hola! Salúdame y dime qué es RMI" }
          ]
        },
        clientId: 'test-client-123'
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP Error: ${response.status}`);
    }

    const result = await response.json();
    console.log('✅ Respuesta del servidor RMI:');
    console.log('Success:', result.success);
    
    if (result.success) {
      console.log('🤖 Respuesta AI:', result.result.content);
    } else {
      console.log('❌ Error:', result.error);
    }
    
  } catch (error) {
    console.error('❌ Error del cliente:', error.message);
    
    if (error.code === 'ECONNREFUSED') {
      console.log('💡 Asegúrate de que el servidor esté ejecutándose en otra terminal con: npm run dev');
    }
  }
}

simpleTest();