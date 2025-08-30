#!/bin/bash

# AI Mail Assistant Setup Script
# This script helps set up the development environment

set -e

echo "🚀 Setting up AI Mail Assistant..."

# Check if we're in a devcontainer
if [ -f /.dockerenv ]; then
    echo "✅ Running in devcontainer"
    IN_CONTAINER=true
else
    echo "💻 Running on local machine"
    IN_CONTAINER=false
fi

# Create data directory for SQLite database
echo "📁 Creating data directory..."
mkdir -p data

# Copy environment variables if they don't exist
if [ ! -f .env ]; then
    echo "📋 Creating .env file from template..."
    cp .env.example .env
    echo "⚠️  Please edit .env file and add your OpenAI API key"
fi

# Install Node.js dependencies
if command -v npm >/dev/null 2>&1; then
    echo "📦 Installing Node.js dependencies..."
    npm install
else
    echo "❌ npm not found. Please install Node.js first."
    exit 1
fi

# Install Python dependencies
if command -v pip3 >/dev/null 2>&1; then
    echo "🐍 Installing Python dependencies..."
    pip3 install -r requirements.txt
elif command -v pip >/dev/null 2>&1; then
    echo "🐍 Installing Python dependencies..."
    pip install -r requirements.txt
else
    echo "❌ pip not found. Please install Python first."
    exit 1
fi

# Build the project
echo "🔨 Building the project..."
npm run build

# Run tests
echo "🧪 Running tests..."
npm test

echo ""
echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Edit the .env file and add your OpenAI API key"
echo "2. Start the development server: npm run dev:server"
echo "3. In another terminal, run: npm run dev"
echo "4. Open http://localhost:3000 in your browser"
echo ""
echo "For more information, see README.md and docs/"
