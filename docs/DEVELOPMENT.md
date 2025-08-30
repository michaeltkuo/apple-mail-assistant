# Development Guide

This guide provides detailed information for developers contributing to or extending the AI Mail Assistant project.

## 🏗️ Architecture Overview

The AI Mail Assistant follows a modular architecture with clear separation of concerns:

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Web Client    │    │   API Server    │    │   OpenAI API    │
│                 │◄──►│                 │◄──►│                 │
│ - UI Controller │    │ - Draft Controller│   │ - GPT Models    │
│ - Draft Manager │    │ - OpenAI Service│    │ - Completions   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
                       ┌─────────────────┐
                       │   SQLite DB     │
                       │                 │
                       │ - Sessions      │
                       │ - Versions      │
                       │ - Feedback      │
                       └─────────────────┘
```

### Core Components

1. **Web Client** (`src/web/`): Browser-based UI for user interaction
2. **API Server** (`src/api/`): Express.js backend handling business logic
3. **Database Layer** (`src/database/`): SQLite persistence with TypeScript models
4. **OpenAI Integration** (`src/api/openai-service.ts`): AI model communication

## 🛠️ Development Environment Setup

### Prerequisites

- **Node.js** v18+ 
- **npm** or **yarn**
- **Git**
- **VS Code** (recommended with extensions)

### Recommended VS Code Extensions

```json
{
  "recommendations": [
    "ms-vscode.vscode-typescript-next",
    "esbenp.prettier-vscode",
    "ms-vscode.vscode-json",
    "ms-python.python",
    "ms-vscode-remote.remote-containers"
  ]
}
```

### Initial Setup

1. **Clone and install dependencies**:
   ```bash
   git clone <repository-url>
   cd ai-assistant
   npm install
   ```

2. **Environment configuration**:
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

3. **Database initialization**:
   ```bash
   # Database will be created automatically on first run
   mkdir -p data
   ```

4. **Build and test**:
   ```bash
   npm run build
   npm test
   ```

### Development Container Setup

The project includes a development container for consistent cross-platform development:

1. **Open in VS Code**:
   ```bash
   code .
   ```

2. **Reopen in container**:
   - `Ctrl/Cmd + Shift + P`
   - "Dev Containers: Reopen in Container"

3. **Container features**:
   - Node.js 18 with npm
   - Python 3.11 for potential ML features
   - All required VS Code extensions
   - Port forwarding for development servers

## 📁 Project Structure Deep Dive

```
ai-assistant/
├── .devcontainer/           # Development container configuration
│   └── devcontainer.json   # Container settings and features
├── .github/                # GitHub-specific files
│   └── copilot-instructions.md  # AI assistant instructions
├── src/                    # Main source code
│   ├── api/               # Backend API layer
│   │   ├── server.ts      # Express server setup and routing
│   │   ├── openai-service.ts  # OpenAI API integration
│   │   └── email-draft-controller.ts  # Business logic controllers
│   ├── database/          # Database layer
│   │   └── database.ts    # SQLite operations and models
│   ├── web/              # Frontend web interface
│   │   ├── index.html    # Main HTML page
│   │   ├── index.ts      # Application entry point
│   │   ├── email-draft-manager.ts  # API client wrapper
│   │   └── ui-controller.ts  # UI state management
│   └── extension/        # Future: Apple Mail extension
├── tests/                # Test suites
│   ├── database.test.ts  # Database layer tests
│   ├── api.test.ts      # API integration tests
│   └── openai-service.test.ts  # AI service tests
├── docs/                 # Documentation
│   ├── API.md           # API documentation
│   ├── DEVELOPMENT.md   # This file
│   └── DEPLOYMENT.md    # Deployment guide
├── dist/                # Built output (generated)
├── data/                # SQLite database files
├── package.json         # Project configuration
├── tsconfig.json       # TypeScript configuration
├── webpack.config.js   # Webpack build configuration
├── jest.config.js      # Jest testing configuration
└── README.md           # Main project documentation
```

## 🔧 Development Workflow

### Daily Development

1. **Start development servers**:
   ```bash
   # Terminal 1: API server with auto-reload
   npm run dev:server
   
   # Terminal 2: Frontend build watcher
   npm run dev
   ```

2. **Open the application**:
   - API: http://localhost:3000
   - Web UI: Open `src/web/index.html` in browser

3. **Run tests during development**:
   ```bash
   # Watch mode for continuous testing
   npm run test:watch
   
   # Single test run
   npm test
   
   # Coverage report
   npm test -- --coverage
   ```

### Code Style and Quality

The project uses several tools for code quality:

```bash
# Linting
npm run lint        # Check for issues
npm run lint:fix    # Auto-fix issues

# Type checking
npx tsc --noEmit   # Check types without building

# Formatting (if Prettier is configured)
npx prettier --write src/
```

## 🎯 Key Development Patterns

### 1. Error Handling

All functions should implement proper error handling:

```typescript
// API Controllers
async createDraft(req: Request, res: Response): Promise<void> {
  try {
    // Business logic here
    res.json(result);
  } catch (error) {
    console.error('Error creating draft:', error);
    res.status(500).json({ error: 'Failed to create draft' });
  }
}

// Service Layer
async generateDraft(request: DraftRequest): Promise<DraftResponse> {
  try {
    const response = await this.apiCall();
    return this.processResponse(response);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      throw new Error(`API error: ${error.response?.data?.error?.message}`);
    }
    throw error;
  }
}
```

### 2. TypeScript Interfaces

Define clear interfaces for all data structures:

```typescript
// Request/Response types
export interface DraftRequest {
  originalEmail: string;
  context?: string;
  tone?: 'professional' | 'casual' | 'formal' | 'friendly';
  length?: 'short' | 'medium' | 'long';
  customPrompt?: string;
}

// Database models
export interface DraftSession {
  id: string;
  originalEmail: string;
  context?: string;
  currentDraft: string;
  currentIndex: number;
  versions: DraftVersion[];
  createdAt: Date;
  updatedAt: Date;
}
```

### 3. Async/Await Patterns

Use consistent async/await patterns:

```typescript
// Good: Proper async handling
async function processEmail(): Promise<Result> {
  const session = await database.createSession(data);
  const draft = await openAI.generateDraft(request);
  await database.saveDraft(session.id, draft);
  return { sessionId: session.id, draft: draft.content };
}

// Good: Error propagation
async function handleRequest(): Promise<void> {
  try {
    await processEmail();
  } catch (error) {
    logger.error('Processing failed:', error);
    throw new APIError('Email processing failed');
  }
}
```

### 4. Database Transactions

For data consistency, use proper transaction patterns:

```typescript
async saveDraftWithVersion(session: DraftSession, version: DraftVersion): Promise<void> {
  // Begin transaction (when implemented)
  try {
    await this.updateDraftSession(session);
    await this.saveDraftVersion(version);
    // Commit transaction
  } catch (error) {
    // Rollback transaction
    throw error;
  }
}
```

## 🧪 Testing Strategy

### Test Structure

```
tests/
├── database.test.ts      # Database operations
├── api.test.ts          # API endpoints (integration)
├── openai-service.test.ts # AI service (mocked)
└── utils/               # Test utilities
    ├── test-helpers.ts  # Common test functions
    └── mocks.ts        # Mock data and functions
```

### Writing Tests

#### Database Tests
```typescript
describe('Database', () => {
  let database: Database;
  
  beforeEach(async () => {
    database = new Database();
    await database.initialize();
  });
  
  afterEach(async () => {
    await database.close();
  });
  
  it('should save and retrieve session', async () => {
    const session = createTestSession();
    await database.saveDraftSession(session);
    
    const retrieved = await database.getDraftSession(session.id);
    expect(retrieved).toEqual(session);
  });
});
```

#### API Tests
```typescript
describe('API Endpoints', () => {
  it('should create draft', async () => {
    const response = await request(app)
      .post('/api/draft')
      .send({ originalEmail: 'test email' })
      .expect(200);
    
    expect(response.body.sessionId).toBeDefined();
    expect(response.body.draft).toBeDefined();
  });
});
```

#### Service Tests with Mocks
```typescript
describe('OpenAIService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });
  
  it('should generate draft', async () => {
    mockedAxios.post.mockResolvedValue(mockOpenAIResponse);
    
    const result = await service.generateDraft(request);
    
    expect(result.content).toBe('expected content');
    expect(mockedAxios.post).toHaveBeenCalledWith(
      expect.stringContaining('chat/completions'),
      expect.objectContaining({ model: 'gpt-3.5-turbo' }),
      expect.any(Object)
    );
  });
});
```

### Test Data Management

Create reusable test data:

```typescript
// tests/utils/test-helpers.ts
export function createTestSession(overrides?: Partial<DraftSession>): DraftSession {
  return {
    id: 'test-session-1',
    originalEmail: 'Test email content',
    currentDraft: 'Test draft',
    currentIndex: 0,
    versions: [],
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  };
}

export function createMockOpenAIResponse(content: string = 'Mock response') {
  return {
    data: {
      choices: [{ message: { content } }],
      usage: { prompt_tokens: 10, completion_tokens: 5, total_tokens: 15 }
    }
  };
}
```

## 🔄 Adding New Features

### 1. API Endpoint

1. **Define types** in appropriate files:
   ```typescript
   // Add to email-draft-controller.ts
   export interface NewFeatureRequest {
     sessionId: string;
     parameters: string[];
   }
   ```

2. **Add controller method**:
   ```typescript
   async newFeature(req: Request, res: Response): Promise<void> {
     try {
       const { sessionId, parameters } = req.body;
       // Implementation
       res.json(result);
     } catch (error) {
       res.status(500).json({ error: 'Failed to process feature' });
     }
   }
   ```

3. **Add route** in `server.ts`:
   ```typescript
   app.post('/api/new-feature', controller.newFeature.bind(controller));
   ```

4. **Write tests**:
   ```typescript
   it('should handle new feature', async () => {
     const response = await request(app)
       .post('/api/new-feature')
       .send(testData)
       .expect(200);
   });
   ```

### 2. Database Schema Changes

1. **Update database.ts**:
   ```typescript
   // Add new table creation in createTables()
   await runAsync(`
     CREATE TABLE IF NOT EXISTS new_table (
       id TEXT PRIMARY KEY,
       session_id TEXT NOT NULL,
       data TEXT NOT NULL,
       created_at DATETIME NOT NULL
     )
   `);
   ```

2. **Add interface**:
   ```typescript
   export interface NewTableRecord {
     id: string;
     sessionId: string;
     data: string;
     createdAt: Date;
   }
   ```

3. **Add methods**:
   ```typescript
   async saveNewRecord(record: NewTableRecord): Promise<void> {
     // Implementation
   }
   
   async getNewRecords(sessionId: string): Promise<NewTableRecord[]> {
     // Implementation
   }
   ```

### 3. Frontend Features

1. **Add to EmailDraftManager**:
   ```typescript
   async newFeature(sessionId: string, params: any): Promise<any> {
     const response = await fetch(`${this.baseUrl}/api/new-feature`, {
       method: 'POST',
       headers: { 'Content-Type': 'application/json' },
       body: JSON.stringify({ sessionId, ...params })
     });
     return response.json();
   }
   ```

2. **Add UI in UIController**:
   ```typescript
   private addNewFeatureUI(): void {
     const button = document.createElement('button');
     button.textContent = 'New Feature';
     button.addEventListener('click', this.handleNewFeature.bind(this));
     // Add to DOM
   }
   ```

## 🐛 Debugging

### API Debugging

1. **Enable debug logging**:
   ```bash
   DEBUG=* npm run dev:server
   ```

2. **VS Code debugging configuration** (`.vscode/launch.json`):
   ```json
   {
     "type": "node",
     "request": "launch",
     "name": "Debug API Server",
     "program": "${workspaceFolder}/src/api/server.ts",
     "runtimeArgs": ["-r", "ts-node/register"],
     "env": {
       "NODE_ENV": "development"
     }
   }
   ```

### Database Debugging

1. **SQLite CLI access**:
   ```bash
   sqlite3 data/ai_mail_assistant.db
   .tables
   .schema draft_sessions
   SELECT * FROM draft_sessions LIMIT 5;
   ```

2. **Database logging**:
   ```typescript
   // Add to database.ts
   private logQuery(sql: string, params?: any[]) {
     if (process.env.DEBUG_DB) {
       console.log('SQL:', sql, 'Params:', params);
     }
   }
   ```

### Frontend Debugging

1. **Browser DevTools**:
   - Network tab for API calls
   - Console for JavaScript errors
   - Application tab for local storage

2. **Debug logging**:
   ```typescript
   // Add debug utility
   const debug = (message: string, data?: any) => {
     if (process.env.NODE_ENV === 'development') {
       console.log(`[DEBUG] ${message}`, data);
     }
   };
   ```

## 📦 Build and Deployment

### Build Process

1. **Development build**:
   ```bash
   npm run build        # Full build
   npm run dev         # Watch mode
   ```

2. **Production build**:
   ```bash
   NODE_ENV=production npm run build
   ```

3. **Build artifacts**:
   - `dist/bundle.js` - Frontend JavaScript
   - Compiled TypeScript in `dist/`

### Environment Configuration

```bash
# Development
NODE_ENV=development
DEBUG=ai-mail-assistant:*
LOG_LEVEL=debug

# Production
NODE_ENV=production
LOG_LEVEL=info
```

### Docker Development

```dockerfile
# Development Dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3000
CMD ["npm", "run", "dev:server"]
```

## 🤝 Contributing Guidelines

### Pull Request Process

1. **Create feature branch**:
   ```bash
   git checkout -b feature/description
   ```

2. **Make changes with tests**:
   ```bash
   # Write code
   # Add tests
   npm test
   npm run lint
   ```

3. **Commit with clear messages**:
   ```bash
   git commit -m "feat: add email template support"
   git commit -m "fix: handle empty draft responses"
   git commit -m "docs: update API documentation"
   ```

4. **Create pull request** with:
   - Clear description
   - Test results
   - Screenshots (if UI changes)

### Code Review Checklist

- [ ] Tests added for new functionality
- [ ] TypeScript types properly defined
- [ ] Error handling implemented
- [ ] Documentation updated
- [ ] No console.log statements in production code
- [ ] Async/await used consistently
- [ ] Database changes properly migrated

### Release Process

1. **Version bump**:
   ```bash
   npm version patch|minor|major
   ```

2. **Update CHANGELOG.md**

3. **Create release tag**:
   ```bash
   git tag -a v1.0.0 -m "Release version 1.0.0"
   git push origin v1.0.0
   ```

## 🔧 Advanced Topics

### Performance Optimization

1. **Database indexing**:
   ```sql
   CREATE INDEX idx_sessions_created_at ON draft_sessions(created_at);
   CREATE INDEX idx_versions_session_id ON draft_versions(session_id);
   ```

2. **API response caching**:
   ```typescript
   // Implement Redis caching for frequently accessed sessions
   ```

3. **Frontend optimization**:
   ```javascript
   // Debounce user input
   // Lazy load components
   // Optimize bundle size
   ```

### Monitoring and Analytics

1. **Add logging**:
   ```typescript
   import winston from 'winston';
   
   const logger = winston.createLogger({
     level: process.env.LOG_LEVEL || 'info',
     format: winston.format.json(),
     transports: [
       new winston.transports.File({ filename: 'app.log' })
     ]
   });
   ```

2. **Metrics collection**:
   ```typescript
   // Track API usage
   // Monitor token consumption
   // Measure response times
   ```

### Security Considerations

1. **Input validation**:
   ```typescript
   import Joi from 'joi';
   
   const draftSchema = Joi.object({
     originalEmail: Joi.string().required().max(10000),
     context: Joi.string().optional().max(1000)
   });
   ```

2. **Rate limiting**:
   ```typescript
   import rateLimit from 'express-rate-limit';
   
   const limiter = rateLimit({
     windowMs: 15 * 60 * 1000, // 15 minutes
     max: 100 // limit each IP to 100 requests per windowMs
   });
   ```

This development guide should provide everything needed to contribute effectively to the AI Mail Assistant project. For specific questions, check the existing code or create an issue for discussion.
