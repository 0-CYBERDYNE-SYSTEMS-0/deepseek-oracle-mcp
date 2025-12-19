# Oracle MCP Server

An MCP (Model Context Protocol) server that allows Claude Code to query the expert-level DeepSeek V3.2 model via OpenRouter API.

## Setup

### 1. Get OpenRouter API Key

1. Go to https://openrouter.io
2. Sign up or log in
3. Navigate to Settings → API Keys
4. Create a new API key
5. Copy the key

### 2. Set Environment Variable

Add your OpenRouter API key to your shell profile:

```bash
export OPENROUTER_API_KEY="your-api-key-here"
```

Add this to `~/.zshrc`, `~/.bashrc`, or `~/.bash_profile` depending on your shell.

### 3. Restart Claude Code

After setting the environment variable, restart Claude Code for it to pick up the API key.

## Usage

Once configured, Claude Code will have access to the `ask_oracle` tool. Use it like this:

```
Can you help me debug this issue? <paste code or error>
```

The oracle tool accepts:
- **query** (required): Your question or task
- **context** (optional): Additional context (code, error messages, etc.)
- **temperature** (optional): 0-2, controls response creativity (default: 0.7)
- **max_tokens** (optional): Max response length (default: 4096)

## Advanced Usage

For complex debugging:
```
Debug this React component. Here's the error: <error message>
```

For code review:
```
Review this code for security issues: <paste code>
```

For architectural decisions:
```
Should I use Redux or Context API? Context: <app details>
```
