export interface DraftResponse {
  sessionId: string;
  draft: string;
  version: number;
  totalVersions: number;
  modification?: string;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  canGoPrevious?: boolean;
  canGoNext?: boolean;
}

export interface SessionInfo {
  sessionId: string;
  originalEmail: string;
  context?: string;
  currentDraft: string;
  currentVersion: number;
  totalVersions: number;
  createdAt: string;
  updatedAt: string;
}

export interface VersionInfo {
  index: number;
  id: string;
  content: string;
  modification: string;
  promptType: string;
  customPrompt?: string;
  createdAt: string;
}

export class EmailDraftManager {
  private baseUrl: string;
  private currentSessionId: string | null = null;

  constructor(baseUrl: string = 'http://localhost:3000') {
    this.baseUrl = baseUrl;
  }

  async createDraft(originalEmail: string, context?: string, tone?: string, length?: string): Promise<DraftResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/api/draft`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          originalEmail,
          context,
          tone,
          length
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to create draft');
      }

      const data = await response.json();
      this.currentSessionId = data.sessionId;
      return data;
    } catch (error) {
      console.error('Error creating draft:', error);
      throw error;
    }
  }

  async modifyDraft(modification: string, customPrompt?: string): Promise<DraftResponse> {
    if (!this.currentSessionId) {
      throw new Error('No active session. Create a draft first.');
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/modify/${this.currentSessionId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          modification,
          customPrompt
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to modify draft');
      }

      return await response.json();
    } catch (error) {
      console.error('Error modifying draft:', error);
      throw error;
    }
  }

  async makeItShorter(): Promise<DraftResponse> {
    return this.modifyDraft('shorter');
  }

  async makeItLonger(): Promise<DraftResponse> {
    return this.modifyDraft('longer');
  }

  async makeItProfessional(): Promise<DraftResponse> {
    return this.modifyDraft('professional');
  }

  async makeItCasual(): Promise<DraftResponse> {
    return this.modifyDraft('casual');
  }

  async rewriteWithPrompt(customPrompt: string): Promise<DraftResponse> {
    return this.modifyDraft('custom', customPrompt);
  }

  async navigateHistory(direction: 'previous' | 'next' | number): Promise<DraftResponse> {
    if (!this.currentSessionId) {
      throw new Error('No active session. Create a draft first.');
    }

    try {
      const body = typeof direction === 'number' 
        ? { targetIndex: direction }
        : { direction };

      const response = await fetch(`${this.baseUrl}/api/session/${this.currentSessionId}/navigate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to navigate history');
      }

      return await response.json();
    } catch (error) {
      console.error('Error navigating history:', error);
      throw error;
    }
  }

  async getSessionInfo(): Promise<SessionInfo> {
    if (!this.currentSessionId) {
      throw new Error('No active session. Create a draft first.');
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/session/${this.currentSessionId}`);

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to get session info');
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting session info:', error);
      throw error;
    }
  }

  async getSessionHistory(): Promise<{ sessionId: string; versions: VersionInfo[] }> {
    if (!this.currentSessionId) {
      throw new Error('No active session. Create a draft first.');
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/session/${this.currentSessionId}/history`);

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to get session history');
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting session history:', error);
      throw error;
    }
  }

  async saveFeedback(
    versionId: string,
    feedbackType: 'positive' | 'negative' | 'neutral',
    modification: string,
    comments?: string
  ): Promise<void> {
    if (!this.currentSessionId) {
      throw new Error('No active session. Create a draft first.');
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/feedback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionId: this.currentSessionId,
          versionId,
          feedbackType,
          modification,
          comments
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Failed to save feedback');
      }
    } catch (error) {
      console.error('Error saving feedback:', error);
      throw error;
    }
  }

  getCurrentSessionId(): string | null {
    return this.currentSessionId;
  }

  setCurrentSessionId(sessionId: string): void {
    this.currentSessionId = sessionId;
  }

  clearSession(): void {
    this.currentSessionId = null;
  }
}
