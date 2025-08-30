# API Documentation

## Overview

The AI Mail Assistant API provides endpoints for creating, modifying, and managing AI-generated email drafts. The API is built with Express.js and TypeScript, offering a RESTful interface for all operations.

## Base URL

```
http://localhost:3000
```

## Authentication

Currently, the API does not require authentication. However, you need a valid OpenAI API key configured in the environment variables.

## Content Type

All requests should use `Content-Type: application/json` for POST requests.

## Response Format

All responses follow a consistent format:

**Success Response:**
```json
{
  "sessionId": "string",
  "draft": "string",
  "version": "number",
  "totalVersions": "number",
  "usage": {
    "prompt_tokens": "number",
    "completion_tokens": "number",
    "total_tokens": "number"
  }
}
```

**Error Response:**
```json
{
  "error": "string"
}
```

## Endpoints

### Health Check

Check the API server status.

**Endpoint:** `GET /health`

**Response:**
```json
{
  "status": "OK",
  "timestamp": "2023-11-15T10:30:00.000Z"
}
```

### Draft Email

Create a new email draft based on an original email.

**Endpoint:** `POST /api/draft`

**Request Body:**
```json
{
  "originalEmail": "string (required)",
  "context": "string (optional)",
  "tone": "professional|casual|formal|friendly (optional)",
  "length": "short|medium|long (optional)"
}
```

**Response:**
```json
{
  "sessionId": "uuid",
  "draft": "Generated email draft content",
  "version": 0,
  "totalVersions": 1,
  "usage": {
    "prompt_tokens": 150,
    "completion_tokens": 75,
    "total_tokens": 225
  }
}
```

**Example:**
```bash
curl -X POST http://localhost:3000/api/draft \
  -H "Content-Type: application/json" \
  -d '{
    "originalEmail": "Hi John, could we schedule a meeting next week to discuss the project? Thanks, Sarah",
    "context": "This is about the Q4 planning project",
    "tone": "professional",
    "length": "medium"
  }'
```

### Modify Draft

Modify an existing draft with different instructions.

**Endpoint:** `POST /api/modify/:sessionId`

**Path Parameters:**
- `sessionId` (string): The session ID from the initial draft creation

**Request Body:**
```json
{
  "modification": "shorter|longer|professional|casual|custom (required)",
  "customPrompt": "string (required only for custom modification)"
}
```

**Response:**
```json
{
  "sessionId": "uuid",
  "draft": "Modified email draft content",
  "version": 1,
  "totalVersions": 2,
  "modification": "make it shorter and more concise",
  "usage": {
    "prompt_tokens": 180,
    "completion_tokens": 60,
    "total_tokens": 240
  }
}
```

**Examples:**

Make it shorter:
```bash
curl -X POST http://localhost:3000/api/modify/your-session-id \
  -H "Content-Type: application/json" \
  -d '{"modification": "shorter"}'
```

Custom modification:
```bash
curl -X POST http://localhost:3000/api/modify/your-session-id \
  -H "Content-Type: application/json" \
  -d '{
    "modification": "custom",
    "customPrompt": "Make it more enthusiastic and include emoji"
  }'
```

### Get Session Information

Retrieve information about a specific session.

**Endpoint:** `GET /api/session/:sessionId`

**Path Parameters:**
- `sessionId` (string): The session ID

**Response:**
```json
{
  "sessionId": "uuid",
  "originalEmail": "Original email content",
  "context": "Additional context",
  "currentDraft": "Current draft content",
  "currentVersion": 2,
  "totalVersions": 3,
  "createdAt": "2023-11-15T10:30:00.000Z",
  "updatedAt": "2023-11-15T10:35:00.000Z"
}
```

### Get Session History

Retrieve the complete history of all versions for a session.

**Endpoint:** `GET /api/session/:sessionId/history`

**Response:**
```json
{
  "sessionId": "uuid",
  "versions": [
    {
      "index": 0,
      "id": "version-uuid-1",
      "content": "First draft content",
      "modification": "initial draft",
      "promptType": "initial",
      "createdAt": "2023-11-15T10:30:00.000Z"
    },
    {
      "index": 1,
      "id": "version-uuid-2",
      "content": "Modified draft content",
      "modification": "make it shorter and more concise",
      "promptType": "shorter",
      "createdAt": "2023-11-15T10:32:00.000Z"
    }
  ]
}
```

### Navigate History

Navigate between different versions of a draft.

**Endpoint:** `POST /api/session/:sessionId/navigate`

**Request Body:**
```json
{
  "direction": "previous|next (optional)",
  "targetIndex": "number (optional)"
}
```

Note: Provide either `direction` or `targetIndex`, not both.

**Response:**
```json
{
  "sessionId": "uuid",
  "draft": "Draft content for the selected version",
  "version": 0,
  "totalVersions": 3,
  "canGoPrevious": false,
  "canGoNext": true
}
```

**Examples:**

Navigate to previous version:
```bash
curl -X POST http://localhost:3000/api/session/your-session-id/navigate \
  -H "Content-Type: application/json" \
  -d '{"direction": "previous"}'
```

Jump to specific version:
```bash
curl -X POST http://localhost:3000/api/session/your-session-id/navigate \
  -H "Content-Type: application/json" \
  -d '{"targetIndex": 0}'
```

### Save Feedback

Save user feedback for analytics and system improvement.

**Endpoint:** `POST /api/feedback`

**Request Body:**
```json
{
  "sessionId": "string (required)",
  "versionId": "string (required)",
  "feedbackType": "positive|negative|neutral (required)",
  "modification": "string (required)",
  "comments": "string (optional)"
}
```

**Response:**
```json
{
  "message": "Feedback saved successfully",
  "feedbackId": "feedback-uuid"
}
```

**Example:**
```bash
curl -X POST http://localhost:3000/api/feedback \
  -H "Content-Type: application/json" \
  -d '{
    "sessionId": "your-session-id",
    "versionId": "your-version-id",
    "feedbackType": "positive",
    "modification": "make it more professional",
    "comments": "Great improvement in tone"
  }'
```

### Get Feedback Analytics

Retrieve analytics data about user feedback.

**Endpoint:** `GET /api/analytics/feedback`

**Response:**
```json
{
  "totalFeedback": 150,
  "positiveCount": 120,
  "negativeCount": 20,
  "neutralCount": 10,
  "commonModifications": [
    {
      "modification": "make it shorter",
      "count": 45
    },
    {
      "modification": "make it more professional",
      "count": 38
    }
  ],
  "averageTokenUsage": {
    "prompt_tokens": 165,
    "completion_tokens": 82,
    "total_tokens": 247
  }
}
```

## Error Codes

### 400 Bad Request
- Missing required fields
- Invalid modification type
- Invalid request format

### 404 Not Found
- Session not found
- Version not found

### 500 Internal Server Error
- OpenAI API errors
- Database errors
- Server configuration issues

## Rate Limiting

The API does not implement rate limiting, but it's subject to OpenAI's API rate limits. Consider implementing client-side throttling for production use.

## Usage Examples

### Complete Workflow Example

```javascript
// 1. Create initial draft
const createResponse = await fetch('http://localhost:3000/api/draft', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    originalEmail: 'Hi, can we meet tomorrow?',
    tone: 'professional'
  })
});
const { sessionId } = await createResponse.json();

// 2. Make it more casual
const modifyResponse = await fetch(`http://localhost:3000/api/modify/${sessionId}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ modification: 'casual' })
});

// 3. Navigate back to original
const navResponse = await fetch(`http://localhost:3000/api/session/${sessionId}/navigate`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ targetIndex: 0 })
});

// 4. Save feedback
await fetch('http://localhost:3000/api/feedback', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    sessionId,
    versionId: 'version-id',
    feedbackType: 'positive',
    modification: 'make it more casual'
  })
});
```

## OpenAI Integration

The API integrates with OpenAI's chat completions endpoint using the following configuration:

- **Model**: gpt-3.5-turbo (configurable via environment variable)
- **Temperature**: 0.7 (balanced creativity and consistency)
- **Max Tokens**: 1000 (suitable for email responses)

### Token Usage

The API tracks and returns token usage for each request, helping you monitor costs and optimize prompts.

## Database Schema

The API uses SQLite with the following main tables:

### draft_sessions
- `id`: Session identifier
- `original_email`: The original email being replied to
- `context`: Additional context provided by user
- `current_draft`: Currently active draft content
- `current_index`: Index of current version
- `created_at`, `updated_at`: Timestamps

### draft_versions
- `id`: Version identifier
- `session_id`: Reference to session
- `content`: Draft content
- `modification`: Description of modification made
- `prompt_type`: Type of prompt used
- `prompt_tokens`, `completion_tokens`, `total_tokens`: Token usage
- `created_at`: Timestamp

### feedback
- `id`: Feedback identifier
- `session_id`: Reference to session
- `version_id`: Reference to specific version
- `feedback_type`: positive/negative/neutral
- `modification`: Type of modification
- `comments`: Optional user comments
- `created_at`: Timestamp

## WebSocket Support (Future)

Real-time features are planned for future versions, including:
- Live draft updates
- Real-time collaboration
- Instant feedback collection
