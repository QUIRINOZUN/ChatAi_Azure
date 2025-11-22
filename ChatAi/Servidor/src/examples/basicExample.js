import { OpenAIService } from "../services/openAIService.js";

async function basicExample() {
  const openAIService = new OpenAIService();

  const messages = [
    { role: "system", content: "You are a helpful assistant." },
    { role: "user", content: "Hola! ¿Puedes saludarme en español?" }
  ];

  try {
    const response = await openAIService.basicCompletion(messages);
    console.log('\nRespuesta básica:');
    console.log(response.choices[0].message.content);
  } catch (error) {
    console.error('\nError:', error);
  }
}

basicExample();
