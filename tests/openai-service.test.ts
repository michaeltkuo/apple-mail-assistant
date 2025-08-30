import { OpenAIService, DraftRequest } from '../src/api/openai-service';

// Mock axios to avoid actual API calls during testing
jest.mock('axios');
const mockedAxios = jest.mocked(require('axios'));

describe('OpenAIService', () => {
  let openAIService: OpenAIService;

  beforeEach(() => {
    // Set environment variables for testing
    process.env.OPENAI_API_KEY = 'test-api-key';
    process.env.OPENAI_MODEL = 'gpt-3.5-turbo';
    
    openAIService = new OpenAIService();
    
    // Clear all mocks
    jest.clearAllMocks();
  });

  afterEach(() => {
    // Clean up environment variables
    delete process.env.OPENAI_API_KEY;
    delete process.env.OPENAI_MODEL;
  });

  describe('Constructor', () => {
    it('should throw error if API key is not provided', () => {
      delete process.env.OPENAI_API_KEY;
      
      expect(() => {
        new OpenAIService();
      }).toThrow('OPENAI_API_KEY environment variable is required');
    });

    it('should use default model if not specified', () => {
      delete process.env.OPENAI_MODEL;
      
      const service = new OpenAIService();
      expect(service).toBeDefined();
    });
  });

  describe('generateDraft', () => {
    it('should generate a draft with default settings', async () => {
      const mockResponse = {
        data: {
          choices: [{
            message: {
              content: 'Thank you for your email. I will review the proposal and get back to you by Friday.'
            }
          }],
          usage: {
            prompt_tokens: 50,
            completion_tokens: 25,
            total_tokens: 75
          }
        }
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const request: DraftRequest = {
        originalEmail: 'Hi, please review our proposal and let us know your thoughts.'
      };

      const result = await openAIService.generateDraft(request);

      expect(result.content).toBe('Thank you for your email. I will review the proposal and get back to you by Friday.');
      expect(result.usage.total_tokens).toBe(75);
      expect(mockedAxios.post).toHaveBeenCalledWith(
        'https://api.openai.com/v1/chat/completions',
        expect.objectContaining({
          model: 'gpt-3.5-turbo',
          messages: expect.arrayContaining([
            expect.objectContaining({
              role: 'system'
            }),
            expect.objectContaining({
              role: 'user',
              content: expect.stringContaining('please review our proposal')
            })
          ]),
          temperature: 0.7,
          max_tokens: 1000
        }),
        expect.objectContaining({
          headers: {
            'Authorization': 'Bearer test-api-key',
            'Content-Type': 'application/json'
          }
        })
      );
    });

    it('should generate a professional tone draft', async () => {
      const mockResponse = {
        data: {
          choices: [{
            message: {
              content: 'Thank you for your correspondence. I shall review the proposal thoroughly.'
            }
          }],
          usage: { prompt_tokens: 55, completion_tokens: 20, total_tokens: 75 }
        }
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const request: DraftRequest = {
        originalEmail: 'Please review our proposal.',
        tone: 'professional'
      };

      await openAIService.generateDraft(request);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          messages: expect.arrayContaining([
            expect.objectContaining({
              role: 'system',
              content: expect.stringContaining('formal, business-appropriate language')
            })
          ])
        }),
        expect.any(Object)
      );
    });

    it('should generate a casual tone draft', async () => {
      const mockResponse = {
        data: {
          choices: [{
            message: { content: 'Hey! Thanks for the email. I\'ll check it out!' }
          }],
          usage: { prompt_tokens: 45, completion_tokens: 15, total_tokens: 60 }
        }
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const request: DraftRequest = {
        originalEmail: 'Check this out!',
        tone: 'casual'
      };

      await openAIService.generateDraft(request);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          messages: expect.arrayContaining([
            expect.objectContaining({
              role: 'system',
              content: expect.stringContaining('friendly, conversational tone')
            })
          ])
        }),
        expect.any(Object)
      );
    });

    it('should generate a short length draft', async () => {
      const mockResponse = {
        data: {
          choices: [{ message: { content: 'Brief response.' } }],
          usage: { prompt_tokens: 40, completion_tokens: 10, total_tokens: 50 }
        }
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const request: DraftRequest = {
        originalEmail: 'Quick question.',
        length: 'short'
      };

      await openAIService.generateDraft(request);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          messages: expect.arrayContaining([
            expect.objectContaining({
              role: 'system',
              content: expect.stringContaining('brief and concise (1-2 paragraphs)')
            })
          ])
        }),
        expect.any(Object)
      );
    });

    it('should use custom prompt when provided', async () => {
      const mockResponse = {
        data: {
          choices: [{ message: { content: 'Custom response based on prompt.' } }],
          usage: { prompt_tokens: 60, completion_tokens: 20, total_tokens: 80 }
        }
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const request: DraftRequest = {
        originalEmail: 'Test email',
        customPrompt: 'Respond with enthusiasm and include emoji'
      };

      await openAIService.generateDraft(request);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          messages: expect.arrayContaining([
            expect.objectContaining({
              role: 'system',
              content: 'Respond with enthusiasm and include emoji'
            })
          ])
        }),
        expect.any(Object)
      );
    });

    it('should include context in user message', async () => {
      const mockResponse = {
        data: {
          choices: [{ message: { content: 'Response with context.' } }],
          usage: { prompt_tokens: 70, completion_tokens: 15, total_tokens: 85 }
        }
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const request: DraftRequest = {
        originalEmail: 'Meeting request',
        context: 'This is regarding the Q4 planning session'
      };

      await openAIService.generateDraft(request);

      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          messages: expect.arrayContaining([
            expect.objectContaining({
              role: 'user',
              content: expect.stringContaining('Additional context: This is regarding the Q4 planning session')
            })
          ])
        }),
        expect.any(Object)
      );
    });

    it('should handle API errors', async () => {
      const mockError = {
        response: {
          data: {
            error: {
              message: 'API quota exceeded'
            }
          }
        }
      };

      mockedAxios.post.mockRejectedValue(mockError);
      mockedAxios.isAxiosError.mockReturnValue(true);

      const request: DraftRequest = {
        originalEmail: 'Test email'
      };

      await expect(openAIService.generateDraft(request)).rejects.toThrow('OpenAI API error: API quota exceeded');
    });

    it('should handle invalid API response', async () => {
      const mockResponse = {
        data: {
          choices: []
        }
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const request: DraftRequest = {
        originalEmail: 'Test email'
      };

      await expect(openAIService.generateDraft(request)).rejects.toThrow('Invalid response from OpenAI API');
    });
  });

  describe('modifyDraft', () => {
    it('should modify a draft with simple instruction', async () => {
      const mockResponse = {
        data: {
          choices: [{
            message: {
              content: 'Modified draft content here.'
            }
          }],
          usage: { prompt_tokens: 80, completion_tokens: 30, total_tokens: 110 }
        }
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      const result = await openAIService.modifyDraft(
        'Original draft content',
        'make it more enthusiastic'
      );

      expect(result.content).toBe('Modified draft content here.');
      expect(result.usage.total_tokens).toBe(110);
      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          messages: expect.arrayContaining([
            expect.objectContaining({
              role: 'user',
              content: expect.stringContaining('make it more enthusiastic')
            })
          ])
        }),
        expect.any(Object)
      );
    });

    it('should include original email context when provided', async () => {
      const mockResponse = {
        data: {
          choices: [{ message: { content: 'Modified with context.' } }],
          usage: { prompt_tokens: 90, completion_tokens: 25, total_tokens: 115 }
        }
      };

      mockedAxios.post.mockResolvedValue(mockResponse);

      await openAIService.modifyDraft(
        'Current draft',
        'make it shorter',
        'Original email being replied to'
      );

      expect(mockedAxios.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          messages: expect.arrayContaining([
            expect.objectContaining({
              role: 'user',
              content: expect.stringContaining('Original email being replied to')
            })
          ])
        }),
        expect.any(Object)
      );
    });

    it('should handle modification API errors', async () => {
      const mockError = {
        response: {
          data: {
            error: {
              message: 'Rate limit exceeded'
            }
          }
        }
      };

      mockedAxios.post.mockRejectedValue(mockError);
      mockedAxios.isAxiosError.mockReturnValue(true);

      await expect(openAIService.modifyDraft(
        'Draft content',
        'make it better'
      )).rejects.toThrow('OpenAI API error: Rate limit exceeded');
    });
  });
});
