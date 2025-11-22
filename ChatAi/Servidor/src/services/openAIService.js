import { createAzureClient } from "../config/azureConfig.js";

export class OpenAIService {
  constructor() {
    console.log('\nConfigurando Azure OpenAI...');
    console.log('   Endpoint:', process.env.AZURE_OPENAI_ENDPOINT);
    console.log('   API Key length:', process.env.AZURE_OPENAI_API_KEY?.length);
    console.log('   Deployment:', process.env.AZURE_OPENAI_DEPLOYMENT_NAME);
    console.log('   Model:', process.env.AZURE_OPENAI_MODEL_NAME);
    
    
    this.client = createAzureClient();
  }

  async basicCompletion(messages, options = {}) {
    const defaultOptions = {
      max_tokens: 4096,
      temperature: 0.7,
      top_p: 0.9,
      model: process.env.AZURE_OPENAI_MODEL_NAME
    };

    try {
        console.log('\nEnviando solicitud a Azure OpenAI...');
      console.log('   Mensajes:', messages.length);
      
      const response = await this.client.chat.completions.create({
        messages,
        ...defaultOptions,
        ...options
      });

        console.log('\nRespuesta recibida de Azure OpenAI');
      
      if (response?.error !== undefined && response.status !== "200") {
        throw response.error;
      }

      return response;
    } catch (error) {
        console.error('\nError en Azure OpenAI:', error);
      throw error;
    }
  }

  async streamingCompletion(messages, options = {}) {
    const defaultOptions = {
      max_tokens: 4096,
      temperature: 0.7,
      top_p: 0.9,
      model: process.env.AZURE_OPENAI_MODEL_NAME,
      stream: true
    };

    try {
        console.log('\nIniciando streaming con Azure OpenAI...');
      
      const response = await this.client.chat.completions.create({
        messages,
        ...defaultOptions,
        ...options
      });

      return response;
    } catch (error) {
        console.error('\nError en streaming Azure OpenAI:', error);
      throw error;
    }
  }
}
