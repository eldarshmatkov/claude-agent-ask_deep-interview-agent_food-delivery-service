# Claude Agent SDK - Overview

> Documentation preserved from: https://docs.claude.com/en/api/agent-sdk/overview
> Date: 2025-10-02

## Introduction

The **Claude Agent SDK** (formerly Claude Code SDK) is designed to help developers build custom AI agents with advanced capabilities for various applications.

## Installation

### TypeScript/Node.js
```bash
npm install @anthropic-ai/claude-agent-sdk
```

### Python
```bash
pip install anthropic-agent-sdk
```

## SDK Options

### TypeScript SDK
- **Platform**: Node.js and web applications
- **Language**: TypeScript/JavaScript
- **Modes**: Streaming and single input modes

### Python SDK
- **Platform**: Python applications and data science
- **Language**: Python
- **Modes**: Streaming and single input modes

## Core Features

### 1. Context Management
- **Automatic context compaction**: Prevents agents from running out of context window
- Intelligent memory management
- Session-based context handling

### 2. Tool Ecosystem
- **File operations**: Read, write, edit files
- **Code execution**: Run code in sandboxed environments
- **Web search**: Access to web information
- **MCP (Model Context Protocol)**: Extensible tool system for custom integrations

### 3. Advanced Permissions
- Fine-grained control over agent capabilities
- Configurable access to tools and resources
- Security-focused permission models

### 4. Production Essentials
- **Error handling**: Built-in error recovery mechanisms
- **Session management**: Persistent conversation state
- **Monitoring**: Track agent performance and usage
- Production-ready reliability

## Authentication Methods

### Claude API Key
- Obtain from Claude Console (https://console.anthropic.com)
- Direct API access
- Standard authentication method

### Amazon Bedrock
- Integration with AWS services
- Enterprise deployment option
- Bedrock-managed infrastructure

### Google Vertex AI
- Google Cloud integration
- Vertex AI managed services
- Enterprise-grade deployment

## Potential Agent Use Cases

### Coding Agents
- **SRE Diagnostic Agents**: Automated system reliability engineering
- **Security Review Bots**: Code security analysis and vulnerability detection
- **Oncall Engineering Assistants**: 24/7 engineering support automation
- **Code Review Agents**: Automated code quality and best practices review

### Business Agents
- **Legal Contract Reviewers**: Automated contract analysis and compliance checking
- **Finance Analysis Assistants**: Financial data processing and insights
- **Customer Support Agents**: Intelligent customer service automation
- **Content Creation Tools**: Automated content generation and editing

## Key Concepts

### Subagents
- Specialized agents for specific tasks
- Hierarchical agent architecture
- Task delegation and orchestration

### Custom Hooks
- Event-driven architecture
- Lifecycle management
- Custom behavior injection points

### Slash Commands
- User-defined commands
- Quick action triggers
- Custom workflow automation

### Project-Level Memory Management
- Persistent knowledge across sessions
- Context retention strategies
- Long-term memory capabilities

## Development Resources

### TypeScript SDK
- **Repository**: GitHub (anthropics/claude-agent-sdk)
- **Issues**: Report bugs via GitHub issues
- **Documentation**: TypeScript-specific guides

### Python SDK
- **Repository**: GitHub (anthropics/claude-agent-sdk-python)
- **Issues**: Report bugs via GitHub issues
- **Documentation**: Python-specific guides

## Architecture Overview

The Agent SDK provides a comprehensive framework for building intelligent, context-aware AI agents across multiple domains and use cases. The architecture emphasizes:

1. **Modularity**: Composable components for flexible agent design
2. **Scalability**: Production-ready infrastructure
3. **Extensibility**: Custom tools and integrations via MCP
4. **Reliability**: Built-in error handling and monitoring
5. **Security**: Fine-grained permissions and access control

## Next Steps

- Review the TypeScript or Python SDK specific documentation
- Explore quickstart guides for hands-on examples
- Check authentication setup for your deployment environment
- Plan your agent architecture based on use cases
