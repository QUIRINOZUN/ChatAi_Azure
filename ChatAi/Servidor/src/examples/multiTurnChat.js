import { OpenAIService } from "../services/openAIService.js";
import readline from "readline";

class MultiTurnChat {
  constructor() {
    this.openAIService = new OpenAIService();
    this.conversationHistory = [
      { role: "system", content: "You are a helpful assistant." }
    ];
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
  }

  async startChat() {
    console.log("Chat iniciado. Escribe 'exit' para salir.\n");
    
    const askQuestion = () => {
      this.rl.question("Tú: ", async (userInput) => {
        if (userInput.toLowerCase() === 'exit') {
          this.rl.close();
          return;
        }

        this.conversationHistory.push({ role: "user", content: userInput });

        try {
          process.stdout.write("Assistant: ");
          const stream = await this.openAIService.streamingCompletion(this.conversationHistory);
          
          let assistantResponse = "";
          for await (const part of stream) {
            const content = part.choices[0]?.delta?.content || '';
            process.stdout.write(content);
            assistantResponse += content;
          }
          process.stdout.write('\n');

          this.conversationHistory.push({ 
            role: "assistant", 
            content: assistantResponse 
          });

        } catch (error) {
          console.error("\nError:", error);
        }

        askQuestion();
      });
    };

    askQuestion();
  }
}

const chat = new MultiTurnChat();
chat.startChat();
