import { OpenAIService } from "../services/openAIService.js";

async function streamingExample() {
  const openAIService = new OpenAIService();

  const messages = [
    { role: "system", content: "You are a helpful assistant." },
    { role: "user", content: "Explain quantum computing in simple terms" }
  ];

  try {
    const stream = await openAIService.streamingCompletion(messages);
    
    console.log("Respuesta en streaming:");
    for await (const part of stream) {
      process.stdout.write(part.choices[0]?.delta?.content || '');
    }
    process.stdout.write('\n');
  } catch (error) {
    console.error("Error:", error);
  }
}

streamingExample();
