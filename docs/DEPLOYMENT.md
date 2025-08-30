# Deployment Guide

This guide covers deploying the AI Mail Assistant to various environments.

## 🎯 Deployment Options

### Local Production
For testing production builds locally.

### Cloud Platforms
- **Heroku**: Simple deployment with Git
- **AWS EC2**: Full control with manual setup
- **Digital Ocean**: Droplet-based deployment
- **Railway**: Modern platform with automatic deployments

### Docker
Containerized deployment for any environment.

## 🚀 Local Production Deployment

### Prerequisites
- Node.js v18+
- SQLite3
- Valid OpenAI API key

### Steps

1. **Clone and build**:
   ```bash
   git clone <repository-url>
   cd ai-assistant
   npm install
   npm run build
   ```

2. **Environment setup**:
   ```bash
   cp .env.example .env
   # Edit .env with production values
   ```

3. **Production environment variables**:
   ```bash
   NODE_ENV=production
   OPENAI_API_KEY=your_openai_api_key
   PORT=3000
   DATABASE_PATH=./data/production.db
   ```

4. **Start production server**:
   ```bash
   npm start
   ```

5. **Process management** (optional):
   ```bash
   # Install PM2 for process management
   npm install -g pm2
   pm2 start src/api/server.js --name ai-mail-assistant
   pm2 startup
   pm2 save
   ```

## 🐳 Docker Deployment

### Dockerfile
```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci --only=production

# Copy source code
COPY . .

# Build the application
RUN npm run build

# Create data directory
RUN mkdir -p data

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3000/health || exit 1

# Start the application
CMD ["npm", "start"]
```

### Build and run
```bash
# Build image
docker build -t ai-mail-assistant .

# Run container
docker run -d \
  --name ai-mail-assistant \
  -p 3000:3000 \
  -e OPENAI_API_KEY=your_key_here \
  -v $(pwd)/data:/app/data \
  ai-mail-assistant
```

### Docker Compose
```yaml
version: '3.8'

services:
  ai-mail-assistant:
    build: .
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - OPENAI_API_KEY=${OPENAI_API_KEY}
      - DATABASE_PATH=/app/data/production.db
    volumes:
      - ./data:/app/data
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
```

Run with:
```bash
echo "OPENAI_API_KEY=your_key_here" > .env
docker-compose up -d
```

## ☁️ Heroku Deployment

### Prerequisites
- Heroku CLI installed
- Heroku account

### Steps

1. **Create Heroku app**:
   ```bash
   heroku create your-app-name
   ```

2. **Set environment variables**:
   ```bash
   heroku config:set OPENAI_API_KEY=your_key_here
   heroku config:set NODE_ENV=production
   ```

3. **Deploy**:
   ```bash
   git push heroku main
   ```

4. **Verify deployment**:
   ```bash
   heroku open
   heroku logs --tail
   ```

### Procfile
```
web: npm start
```

### Heroku configuration
```json
{
  "name": "ai-mail-assistant",
  "description": "AI-powered email drafting assistant",
  "repository": "https://github.com/your-username/ai-assistant",
  "logo": "https://example.com/logo.png",
  "keywords": ["ai", "email", "assistant", "openai"],
  "env": {
    "OPENAI_API_KEY": {
      "description": "OpenAI API key for AI functionality"
    },
    "NODE_ENV": {
      "value": "production"
    }
  },
  "formation": {
    "web": {
      "quantity": 1,
      "size": "hobby"
    }
  },
  "buildpacks": [
    {
      "url": "heroku/nodejs"
    }
  ]
}
```

## 🌊 Digital Ocean Deployment

### Droplet Setup

1. **Create droplet**:
   - Ubuntu 22.04 LTS
   - At least 1GB RAM
   - SSH key access

2. **Initial server setup**:
   ```bash
   # Update system
   sudo apt update && sudo apt upgrade -y
   
   # Install Node.js
   curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
   sudo apt-get install -y nodejs
   
   # Install nginx (optional, for reverse proxy)
   sudo apt install nginx -y
   
   # Install PM2 for process management
   sudo npm install -g pm2
   ```

3. **Deploy application**:
   ```bash
   # Clone repository
   git clone <repository-url>
   cd ai-assistant
   
   # Install dependencies and build
   npm install
   npm run build
   
   # Set up environment
   cp .env.example .env
   # Edit .env with production values
   
   # Start with PM2
   pm2 start src/api/server.js --name ai-mail-assistant
   pm2 startup ubuntu
   pm2 save
   ```

4. **Nginx configuration** (optional):
   ```nginx
   server {
       listen 80;
       server_name your-domain.com;
       
       location / {
           proxy_pass http://localhost:3000;
           proxy_http_version 1.1;
           proxy_set_header Upgrade $http_upgrade;
           proxy_set_header Connection 'upgrade';
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;
           proxy_cache_bypass $http_upgrade;
       }
   }
   ```

## 🔧 AWS EC2 Deployment

### EC2 Instance Setup

1. **Launch EC2 instance**:
   - Amazon Linux 2 or Ubuntu 22.04
   - t3.micro or larger
   - Security group allowing HTTP (80) and HTTPS (443)

2. **Connect and setup**:
   ```bash
   # Connect via SSH
   ssh -i your-key.pem ec2-user@your-instance-ip
   
   # Install Node.js (Amazon Linux 2)
   curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
   source ~/.bashrc
   nvm install 18
   nvm use 18
   
   # Install Git
   sudo yum install git -y  # Amazon Linux 2
   # or
   sudo apt install git -y  # Ubuntu
   ```

3. **Deploy application**:
   ```bash
   git clone <repository-url>
   cd ai-assistant
   npm install
   npm run build
   
   # Set up environment
   cp .env.example .env
   # Configure production values
   
   # Install PM2 and start
   npm install -g pm2
   pm2 start src/api/server.js --name ai-mail-assistant
   pm2 startup
   pm2 save
   ```

### SSL with Let's Encrypt

```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx -y

# Get certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

## 🚦 Health Checks and Monitoring

### Application Health Check

The application includes a health endpoint:
```
GET /health
```

Returns:
```json
{
  "status": "OK",
  "timestamp": "2023-11-15T10:30:00.000Z"
}
```

### Monitoring Setup

1. **Basic monitoring script**:
   ```bash
   #!/bin/bash
   # health-check.sh
   
   URL="http://localhost:3000/health"
   RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" $URL)
   
   if [ $RESPONSE != "200" ]; then
       echo "Health check failed: $RESPONSE"
       # Restart application
       pm2 restart ai-mail-assistant
       # Send notification
       echo "Application restarted at $(date)" | mail -s "AI Mail Assistant Alert" admin@example.com
   fi
   ```

2. **Cron job for monitoring**:
   ```bash
   # Add to crontab
   */5 * * * * /path/to/health-check.sh
   ```

### Log Management

1. **PM2 logs**:
   ```bash
   pm2 logs ai-mail-assistant
   pm2 logs --lines 100
   ```

2. **Log rotation**:
   ```bash
   pm2 install pm2-logrotate
   pm2 set pm2-logrotate:max_size 10M
   pm2 set pm2-logrotate:retain 30
   ```

## 🔐 Security Considerations

### Environment Variables
- Never commit `.env` files
- Use secure environment variable management
- Rotate API keys regularly

### Network Security
```bash
# Firewall setup (Ubuntu)
sudo ufw enable
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
```

### Application Security
- Keep dependencies updated: `npm audit fix`
- Use HTTPS in production
- Implement rate limiting
- Validate all inputs
- Monitor for suspicious activity

## 📊 Performance Optimization

### Database Optimization
```sql
-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_draft_sessions_created_at ON draft_sessions(created_at);
CREATE INDEX IF NOT EXISTS idx_draft_versions_session_id ON draft_versions(session_id);
CREATE INDEX IF NOT EXISTS idx_feedback_session_id ON feedback(session_id);
```

### Caching (Optional)
```javascript
// Add Redis for session caching
const redis = require('redis');
const client = redis.createClient();

// Cache frequently accessed sessions
await client.setex(`session:${sessionId}`, 3600, JSON.stringify(session));
```

## 🔄 Backup and Recovery

### Database Backup
```bash
#!/bin/bash
# backup.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups"
DB_PATH="/app/data/production.db"

# Create backup
cp $DB_PATH $BACKUP_DIR/ai_mail_assistant_$DATE.db

# Keep only last 7 days of backups
find $BACKUP_DIR -name "ai_mail_assistant_*.db" -mtime +7 -delete
```

### Automated Backups
```bash
# Add to crontab
0 2 * * * /path/to/backup.sh
```

## 🐛 Troubleshooting

### Common Issues

1. **Application won't start**:
   ```bash
   # Check logs
   pm2 logs ai-mail-assistant
   
   # Check environment variables
   printenv | grep OPENAI
   
   # Check Node.js version
   node --version
   ```

2. **Database issues**:
   ```bash
   # Check database file permissions
   ls -la data/
   
   # Test database connection
   sqlite3 data/production.db ".tables"
   ```

3. **OpenAI API errors**:
   ```bash
   # Test API key
   curl -H "Authorization: Bearer $OPENAI_API_KEY" \
        https://api.openai.com/v1/models
   ```

### Recovery Procedures

1. **Application recovery**:
   ```bash
   # Stop application
   pm2 stop ai-mail-assistant
   
   # Pull latest code
   git pull origin main
   
   # Rebuild
   npm install
   npm run build
   
   # Restart
   pm2 restart ai-mail-assistant
   ```

2. **Database recovery**:
   ```bash
   # Restore from backup
   cp /backups/ai_mail_assistant_YYYYMMDD_HHMMSS.db data/production.db
   
   # Restart application
   pm2 restart ai-mail-assistant
   ```

## 📞 Support

For deployment issues:
1. Check application logs
2. Verify environment variables
3. Test network connectivity
4. Review security group settings
5. Check system resources (CPU, memory, disk)

For production support, ensure you have:
- Monitoring in place
- Backup procedures
- Recovery documentation
- Alert notifications configured
