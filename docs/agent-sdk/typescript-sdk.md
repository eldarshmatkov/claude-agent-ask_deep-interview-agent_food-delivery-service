# Claude Agent SDK - TypeScript Documentation

> Documentation preserved from: https://docs.claude.com/en/api/agent-sdk/typescript
> Date: 2025-10-02

## Installation

```bash
npm install @anthropic-ai/claude-agent-sdk
```

## Main Functions

### `query()`
The primary method for interacting with Claude. Creates an async generator that streams messages.

**Usage:**
```typescript
import { query } from '@anthropic-ai/claude-agent-sdk';

const stream = query({
  prompt: "Your prompt here",
  // ... configuration options
});

for await (const message of stream) {
  console.log(message);
}
```

**Features:**
- Streams responses asynchronously
- Supports conversation context
- Handles tool calls automatically
- Manages session state

### `tool()`
Creates type-safe MCP (Model Context Protocol) tool definitions.

**Usage:**
```typescript
import { tool } from '@anthropic-ai/claude-agent-sdk';

const myTool = tool({
  name: 'my_custom_tool',
  description: 'Description of what the tool does',
  inputSchema: {
    type: 'object',
    properties: {
      param1: { type: 'string' },
      param2: { type: 'number' }
    },
    required: ['param1']
  },
  handler: async (input) => {
    // Tool implementation
    return { result: 'success' };
  }
});
```

**Features:**
- Type-safe tool definitions
- Automatic input validation
- Async handler support
- MCP protocol compliance

### `createSdkMcpServer()`
Creates an MCP server instance in the same process.

**Usage:**
```typescript
import { createSdkMcpServer } from '@anthropic-ai/claude-agent-sdk';

const server = createSdkMcpServer({
  tools: [myTool1, myTool2],
  // ... server configuration
});
```

**Features:**
- In-process MCP server
- Custom tool registration
- Server lifecycle management

## Configuration Options

### System Prompts
Customize Claude's behavior and personality:

```typescript
const stream = query({
  prompt: "User question",
  systemPrompt: "You are a helpful assistant specializing in...",
});
```

### Permission Modes
Control what actions the agent can perform:

```typescript
const stream = query({
  prompt: "User question",
  permissions: {
    allowedTools: ['read_file', 'write_file'],
    disallowedTools: ['execute_code'],
    allowedDirectories: ['/safe/path'],
  }
});
```

### Subagents
Define specialized sub-agents for specific tasks:

```typescript
const stream = query({
  prompt: "User question",
  subagents: [
    {
      name: 'code-reviewer',
      systemPrompt: 'You are an expert code reviewer...',
      tools: ['read_file', 'grep']
    }
  ]
});
```

### Tool Access Control
Fine-grained control over tool availability:

```typescript
const stream = query({
  prompt: "User question",
  allowedTools: ['read_file', 'write_file', 'bash'],
  disallowedTools: ['web_search']
});
```

### Directory Access Control
Limit file system access:

```typescript
const stream = query({
  prompt: "User question",
  allowedDirectories: ['/project/src', '/project/docs'],
  disallowedDirectories: ['/project/secrets']
});
```

## Type Definitions

### Tool Types
```typescript
interface ToolInput {
  [key: string]: any;
}

interface ToolOutput {
  [key: string]: any;
}

interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: JSONSchema;
  handler: (input: ToolInput) => Promise<ToolOutput>;
}
```

### Message Types
```typescript
interface Message {
  role: 'user' | 'assistant';
  content: string;
  toolCalls?: ToolCall[];
}

interface ToolCall {
  name: string;
  input: ToolInput;
  output?: ToolOutput;
}
```

### Hook Events
```typescript
interface HookEvents {
  onStart?: () => void;
  onMessage?: (message: Message) => void;
  onToolCall?: (toolCall: ToolCall) => void;
  onError?: (error: Error) => void;
  onEnd?: () => void;
}
```

### Permission Types
```typescript
interface Permissions {
  allowedTools?: string[];
  disallowedTools?: string[];
  allowedDirectories?: string[];
  disallowedDirectories?: string[];
  maxFileSize?: number;
  maxExecutionTime?: number;
}
```

## Advanced Configuration

### Model Selection
```typescript
const stream = query({
  prompt: "User question",
  model: 'claude-3-5-sonnet-20241022', // or other Claude models
});
```

### Session Management
```typescript
const stream = query({
  prompt: "User question",
  sessionId: 'unique-session-id',
  contextWindow: 200000 // tokens
});
```

### Hooks Integration
```typescript
const stream = query({
  prompt: "User question",
  hooks: {
    onStart: () => console.log('Query started'),
    onMessage: (msg) => console.log('Message:', msg),
    onToolCall: (call) => console.log('Tool called:', call.name),
    onError: (err) => console.error('Error:', err),
    onEnd: () => console.log('Query completed')
  }
});
```

### Execution Environment
```typescript
const stream = query({
  prompt: "User question",
  environment: {
    workingDirectory: '/project',
    environmentVariables: {
      NODE_ENV: 'production'
    }
  }
});
```

## Best Practices

### 1. Type Safety
Always use TypeScript's type system for better development experience:
```typescript
import type { QueryOptions, Message } from '@anthropic-ai/claude-agent-sdk';

const options: QueryOptions = {
  // Fully typed configuration
};
```

### 2. Error Handling
Implement proper error handling for production:
```typescript
try {
  const stream = query({ prompt: "Question" });
  for await (const message of stream) {
    // Process message
  }
} catch (error) {
  console.error('Query failed:', error);
  // Handle error appropriately
}
```

### 3. Resource Cleanup
Ensure proper cleanup of resources:
```typescript
const controller = new AbortController();

const stream = query({
  prompt: "Question",
  signal: controller.signal
});

// Later, to cancel:
controller.abort();
```

### 4. Context Management
Be mindful of context window limits:
```typescript
const stream = query({
  prompt: "Question",
  maxTokens: 4096,
  contextCompaction: true // Enable automatic context compaction
});
```

## Examples

### Simple Chat Bot
```typescript
import { query } from '@anthropic-ai/claude-agent-sdk';

async function chatBot(userMessage: string) {
  const stream = query({
    prompt: userMessage,
    systemPrompt: "You are a helpful assistant."
  });

  for await (const message of stream) {
    if (message.role === 'assistant') {
      console.log(message.content);
    }
  }
}
```

### Tool-Enabled Agent
```typescript
import { query, tool } from '@anthropic-ai/claude-agent-sdk';

const weatherTool = tool({
  name: 'get_weather',
  description: 'Get current weather for a city',
  inputSchema: {
    type: 'object',
    properties: {
      city: { type: 'string' }
    },
    required: ['city']
  },
  handler: async ({ city }) => {
    // Fetch weather data
    return { temperature: 72, conditions: 'sunny' };
  }
});

const stream = query({
  prompt: "What's the weather in San Francisco?",
  tools: [weatherTool]
});
```

### File Processing Agent
```typescript
const stream = query({
  prompt: "Analyze all TypeScript files in the src directory",
  allowedTools: ['read_file', 'glob', 'grep'],
  allowedDirectories: ['/project/src'],
  systemPrompt: "You are a code analysis expert."
});
```

## Debugging

### Enable Verbose Logging
```typescript
const stream = query({
  prompt: "Question",
  debug: true,
  logLevel: 'verbose'
});
```

### Monitor Tool Calls
```typescript
const stream = query({
  prompt: "Question",
  hooks: {
    onToolCall: (call) => {
      console.log(`Tool: ${call.name}`);
      console.log(`Input:`, call.input);
      console.log(`Output:`, call.output);
    }
  }
});
```

## Performance Optimization

### Streaming for Responsiveness
Always use streaming for better UX:
```typescript
for await (const message of stream) {
  // Display partial results as they arrive
  updateUI(message);
}
```

### Caching Frequently Used Tools
```typescript
const cachedTools = [tool1, tool2, tool3];

const stream = query({
  prompt: "Question",
  tools: cachedTools // Reuse tool definitions
});
```

### Limit Context Window
```typescript
const stream = query({
  prompt: "Question",
  maxContextTokens: 100000, // Prevent excessive memory usage
  contextCompaction: true
});
```
