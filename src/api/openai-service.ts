import axios from 'axios';

export interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface DraftRequest {
  originalEmail: string;
  context?: string;
  tone?: 'professional' | 'casual' | 'formal' | 'friendly';
  length?: 'short' | 'medium' | 'long';
  customPrompt?: string;
}

export interface DraftResponse {
  content: string;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export class OpenAIService {
  private apiKey: string;
  private model: string;
  private baseURL: string = 'https://api.openai.com/v1';

  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY || '';
    this.model = process.env.OPENAI_MODEL || 'gpt-3.5-turbo';
    
    if (!this.apiKey) {
      throw new Error('OPENAI_API_KEY environment variable is required');
    }
  }

  private buildSystemPrompt(tone?: string, length?: string): string {
    let prompt = `You are an AI assistant that helps draft professional email replies. 
Your task is to analyze the original email and draft an appropriate response.

Guidelines:
- Be contextually appropriate and relevant
- Maintain professional communication standards
- Keep the response focused and clear
- Use proper email etiquette`;

    if (tone) {
      switch (tone) {
        case 'professional':
          prompt += '\n- Use formal, business-appropriate language';
          break;
        case 'casual':
          prompt += '\n- Use friendly, conversational tone while remaining respectful';
          break;
        case 'formal':
          prompt += '\n- Use very formal, corporate language';
          break;
        case 'friendly':
          prompt += '\n- Use warm, approachable language';
          break;
      }
    }

    if (length) {
      switch (length) {
        case 'short':
          prompt += '\n- Keep the response brief and concise (1-2 paragraphs)';
          break;
        case 'medium':
          prompt += '\n- Provide a moderate length response (2-3 paragraphs)';
          break;
        case 'long':
          prompt += '\n- Provide a detailed, comprehensive response (3+ paragraphs)';
          break;
      }
    }

    return prompt;
  }

  async generateDraft(request: DraftRequest): Promise<DraftResponse> {
    try {
      const messages: OpenAIMessage[] = [];

      if (request.customPrompt) {
        messages.push({
          role: 'system',
          content: request.customPrompt
        });
      } else {
        messages.push({
          role: 'system',
          content: this.buildSystemPrompt(request.tone, request.length)
        });
      }

      let userMessage = `Please draft a reply to the following email:\n\n${request.originalEmail}`;
      
      if (request.context) {
        userMessage += `\n\nAdditional context: ${request.context}`;
      }

      messages.push({
        role: 'user',
        content: userMessage
      });

      const response = await axios.post(
        `${this.baseURL}/chat/completions`,
        {
          model: this.model,
          messages: messages,
          temperature: 0.7,
          max_tokens: 1000,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const choice = response.data.choices[0];
      if (!choice || !choice.message) {
        throw new Error('Invalid response from OpenAI API');
      }

      return {
        content: choice.message.content.trim(),
        usage: response.data.usage
      };
    } catch (error) {
      console.error('OpenAI API error:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(`OpenAI API error: ${error.response?.data?.error?.message || error.message}`);
      }
      throw error;
    }
  }

  async modifyDraft(originalDraft: string, modification: string, originalEmail?: string): Promise<DraftResponse> {
    try {
      const messages: OpenAIMessage[] = [
        {
          role: 'system',
          content: `You are an AI assistant that modifies email drafts based on user feedback.
Take the existing draft and modify it according to the user's request while maintaining the core message and appropriate email format.`
        },
        {
          role: 'user',
          content: `Here is the current email draft:
"${originalDraft}"

${originalEmail ? `Original email being replied to:
"${originalEmail}"

` : ''}Please modify this draft to: ${modification}`
        }
      ];

      const response = await axios.post(
        `${this.baseURL}/chat/completions`,
        {
          model: this.model,
          messages: messages,
          temperature: 0.7,
          max_tokens: 1000,
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiKey}`,
            'Content-Type': 'application/json',
          },
        }
      );

      const choice = response.data.choices[0];
      if (!choice || !choice.message) {
        throw new Error('Invalid response from OpenAI API');
      }

      return {
        content: choice.message.content.trim(),
        usage: response.data.usage
      };
    } catch (error) {
      console.error('OpenAI API error:', error);
      if (axios.isAxiosError(error)) {
        throw new Error(`OpenAI API error: ${error.response?.data?.error?.message || error.message}`);
      }
      throw error;
    }
  }
}
