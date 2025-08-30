# AI Mail Assistant - Apple Mail Extension

An intelligent Apple Mail extension that leverages OpenAI's GPT models to help users draft email replies with customizable tones, lengths, and prompts. The extension provides version history, navigation, and feedback collection to continuously improve the AI's performance.

## 🎯 Features

### Core Functionality
- **✨ Draft Email Replies**: Automatically generate contextually appropriate email responses
- **🎨 Tone Adjustment**: Make responses more professional, casual, formal, or friendly
- **📏 Length Control**: Generate shorter, longer, or medium-length responses
- **✏️ Custom Prompts**: Use custom instructions for specialized responses
- **📚 Version History**: Navigate through all generated versions
- **💾 Feedback System**: Store user feedback to improve system prompts
- **🔄 Real-time Navigation**: Move between different draft versions seamlessly

### Technical Features
- **🐳 Development Container**: Cross-platform development with consistent environment
- **🧪 Comprehensive Testing**: Full test suite covering all major functionality
- **📊 Analytics Dashboard**: Track usage patterns and feedback trends
- **🗄️ SQLite Database**: Persistent storage for sessions and feedback
- **🌐 RESTful API**: Clean API design for easy integration
- **📱 Responsive Web Interface**: Works on desktop and mobile devices

## 🛠️ Technology Stack

- **Backend**: Node.js, Express, TypeScript
- **Database**: SQLite3 with structured schema
- **AI Integration**: OpenAI GPT-3.5/GPT-4 API
- **Frontend**: Vanilla TypeScript, HTML5, CSS3
- **Testing**: Jest, Supertest for comprehensive test coverage
- **Build Tools**: Webpack, TypeScript compiler
- **Development**: Docker development containers for cross-platform support

## 🚀 Quick Start

### Prerequisites

- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **OpenAI API Key** ([Get one here](https://platform.openai.com/api-keys))
- **VS Code** with Dev Containers extension (for development container support)

### Option 1: Development Container (Recommended)

1. **Clone the repository**:
   ```bash
   git clone https://github.com/michaeltkuo/apple-mail-assistant.git
   cd apple-mail-assistant
   ```

2. **Open in VS Code**:
   ```bash
   code .
   ```

3. **Reopen in Container**:
   - Press `Ctrl/Cmd + Shift + P`
   - Select "Dev Containers: Reopen in Container"
   - Wait for the container to build and initialize

4. **Set up environment variables**:
   ```bash
   cp .env.example .env
   # Edit .env file with your OpenAI API key
   # IMPORTANT: Never commit the .env file to version control
   ```

5. **Install dependencies** (if not already done):
   ```bash
   npm install
   ```

6. **Start the application**:
   ```bash
   npm run dev:server  # Start API server
   npm run dev         # Start webpack in watch mode
   ```

7. **Open the web interface**:
   - Run: `npm run serve` (starts http-server and opens browser)
   - Or manually: `npx http-server . -p 8080` then navigate to `http://localhost:8080/src/web/index.html`

### Option 2: Local Development

1. **Clone and install**:
   ```bash
   git clone https://github.com/michaeltkuo/apple-mail-assistant.git
   cd apple-mail-assistant
   npm install
   ```

2. **Set up environment**:
   ```bash
   cp .env.example .env
   # Edit .env file with your OpenAI API key
   # IMPORTANT: Never commit the .env file to version control
   ```

3. **Build and run**:
   ```bash
   npm run build       # Build the project
   npm start          # Start the API server
   ```

4. **Development mode**:
   ```bash
   npm run dev:server  # Start server in development mode
   npm run dev         # Start webpack watcher
   ```

## 📖 Usage Guide

### Basic Email Drafting

1. **Start a new draft**:
   - Paste the original email in the "Original Email" field
   - Optionally add context and select initial tone/length
   - Click "Draft Email"

2. **Modify the draft**:
   - Use quick action buttons (Shorter, Longer, Professional, Casual)
   - Or use "Re-write Prompt" for custom instructions

3. **Navigate versions**:
   - Use Previous/Next buttons to move between versions
   - Click "View History" to see all versions and jump to any one
   - Current version indicator shows your position

4. **Copy and use**:
   - Click "Copy to Clipboard" to copy the current draft
   - Paste into your email client

### Advanced Features

#### Custom Prompts
Use the "Re-write Prompt" feature for specialized instructions:
- "Make it more technical and include specific metrics"
- "Add humor while maintaining professionalism"
- "Focus on next steps and action items"

#### Version Navigation
- **Previous/Next**: Step through versions chronologically
- **History View**: See all versions with timestamps and modifications
- **Jump to Version**: Click any version in history to navigate directly

#### Feedback System
The system automatically collects usage patterns to improve:
- Most common modifications
- Token usage statistics
- User interaction patterns

## 🧪 Testing

### Run All Tests
```bash
npm test
```

### Run Specific Test Suites
```bash
# Database tests
npm test tests/database.test.ts

# API endpoint tests
npm test tests/api.test.ts

# OpenAI service tests
npm test tests/openai-service.test.ts
```

### Test Coverage
```bash
npm test -- --coverage
```

### Watch Mode (for development)
```bash
npm run test:watch
```

## 🔧 Development

### Project Structure
```
src/
├── api/                    # Backend API services
│   ├── server.ts          # Express server setup
│   ├── openai-service.ts  # OpenAI integration
│   └── email-draft-controller.ts  # API endpoints
├── database/              # Database layer
│   └── database.ts        # SQLite database operations
├── web/                   # Frontend web interface
│   ├── index.html         # Main HTML page
│   ├── index.ts          # Application entry point
│   ├── email-draft-manager.ts  # API client
│   └── ui-controller.ts   # UI management
└── extension/             # Apple Mail extension (future)

tests/                     # Test suites
├── database.test.ts       # Database tests
├── api.test.ts           # API integration tests
└── openai-service.test.ts # OpenAI service tests

docs/                      # Documentation
├── API.md                # API documentation
├── DEVELOPMENT.md        # Development guide
└── DEPLOYMENT.md         # Deployment instructions
```

### Key Components

#### 1. Database Layer (`src/database/database.ts`)
- SQLite-based persistent storage
- Session management
- Version history tracking
- Feedback analytics

#### 2. API Layer (`src/api/`)
- RESTful endpoints for all operations
- OpenAI integration
- Error handling and validation
- Token usage tracking

#### 3. Web Interface (`src/web/`)
- Responsive design
- Real-time feedback
- Version navigation
- Copy-to-clipboard functionality

### Development Commands
```bash
# Development server with auto-reload
npm run dev:server

# Build for production
npm run build

# Lint code
npm run lint
npm run lint:fix

# Type checking
npx tsc --noEmit
```

## 🚀 Deployment

### Production Build
```bash
npm run build
npm start
```

### Environment Variables
```bash
# Required
OPENAI_API_KEY=your_openai_api_key_here

# Optional
OPENAI_MODEL=gpt-3.5-turbo  # or gpt-4
DATABASE_PATH=./data/ai_mail_assistant.db
PORT=3000
NODE_ENV=production
```

### Docker Deployment
```bash
# Build image
docker build -t ai-mail-assistant .

# Run container
docker run -p 3000:3000 \
  -e OPENAI_API_KEY=your_key_here \
  -v $(pwd)/data:/app/data \
  ai-mail-assistant
```

## 📊 API Documentation

### Base URL
```
http://localhost:3000/api
```

### Endpoints

#### Create Draft
```http
POST /api/draft
Content-Type: application/json

{
  \"originalEmail\": \"string\",
  \"context\": \"string (optional)\",
  \"tone\": \"professional|casual|formal|friendly (optional)\",
  \"length\": \"short|medium|long (optional)\"
}
```

#### Modify Draft
```http
POST /api/modify/:sessionId
Content-Type: application/json

{
  \"modification\": \"shorter|longer|professional|casual|custom\",
  \"customPrompt\": \"string (required for custom)\"
}
```

#### Navigate History
```http
POST /api/session/:sessionId/navigate
Content-Type: application/json

{
  \"direction\": \"previous|next\",
  \"targetIndex\": \"number (optional)\"
}
```

#### Get Session Info
```http
GET /api/session/:sessionId
```

#### Save Feedback
```http
POST /api/feedback
Content-Type: application/json

{
  \"sessionId\": \"string\",
  \"versionId\": \"string\",
  \"feedbackType\": \"positive|negative|neutral\",
  \"modification\": \"string\",
  \"comments\": \"string (optional)\"
}
```

## 🔒 Security

### Sensitive Data Protection
This project includes a comprehensive `.gitignore` file that prevents sensitive data from being committed to version control:

- **Environment Variables**: `.env` files containing API keys and secrets
- **Database Files**: SQLite databases with user data (`*.db`, `data/` directory)
- **API Keys**: Certificate files, private keys, and configuration files
- **Build Artifacts**: Compiled code and temporary files
- **Development Files**: Local overrides and temporary development data

### Important Security Notes
- **Never commit your `.env` file** - it contains your OpenAI API key
- **Keep your OpenAI API key secure** - treat it like a password
- **Regularly rotate API keys** - especially if they may have been compromised
- **Use environment-specific configurations** - different keys for development/production

### Safe Repository Sharing
The `.gitignore` file ensures that when you share this repository:
- ✅ Source code and documentation are included
- ✅ Configuration examples (`.env.example`) are shared
- ❌ Actual API keys and secrets are excluded
- ❌ Database files with user data are excluded
- ❌ Build artifacts and dependencies are excluded

## 🤝 Contributing

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **Make your changes and add tests**
4. **Run the test suite**: `npm test`
5. **Commit your changes**: `git commit -m 'Add amazing feature'`
6. **Push to the branch**: `git push origin feature/amazing-feature`
7. **Open a Pull Request**

### Code Style
- Use TypeScript for type safety
- Follow the existing code formatting
- Add JSDoc comments for public APIs
- Write tests for new functionality

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

### Common Issues

#### API Key Issues
- Ensure your OpenAI API key is valid and has sufficient credits
- Check that the `.env` file is properly configured
- Verify the API key has the necessary permissions

#### Connection Issues
- Ensure the API server is running on the correct port
- Check firewall settings
- Verify network connectivity

#### Build Issues
- Clear `node_modules` and reinstall: `rm -rf node_modules && npm install`
- Check Node.js version compatibility
- Ensure all dependencies are installed

### Getting Help
- Check the [Issues](https://github.com/michaeltkuo/apple-mail-assistant/issues) page
- Create a new issue with detailed information
- Include error messages and environment details

## 🎯 Roadmap

### Near Term
- [ ] Apple Mail extension integration
- [ ] Improved UI/UX design
- [ ] Additional AI model support
- [ ] Email template library

### Long Term
- [ ] Multi-language support
- [ ] Advanced prompt engineering
- [ ] Enterprise features
- [ ] Mobile app development

---

Built with ❤️ using OpenAI's powerful language models.
