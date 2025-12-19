import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  ListToolsRequestSchema,
  CallToolRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import axios from "axios";
import * as dotenv from "dotenv";
import * as fs from "fs";
import * as path from "path";

dotenv.config();

const server = new Server(
  {
    name: "oracle-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

function getApiKey(): string {
  if (process.env.OPENROUTER_API_KEY) {
    return process.env.OPENROUTER_API_KEY;
  }

  const envFiles = [
    path.join(process.env.HOME || "", ".env"),
    path.join(process.cwd(), ".env"),
    path.join(process.cwd(), ".env.local"),
  ];

  for (const file of envFiles) {
    if (fs.existsSync(file)) {
      const content = fs.readFileSync(file, "utf-8");
      const match = content.match(/OPENROUTER_API_KEY\s*=\s*(.+)/);
      if (match) {
        return match[1].trim();
      }
    }
  }

  throw new Error(
    "OPENROUTER_API_KEY not found. Set it in environment variable or .env file"
  );
}

const OPENROUTER_API_KEY = getApiKey();
const OPENROUTER_BASE_URL = "https://openrouter.io/api/v1";

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "ask_oracle",
        description:
          "Query the oracle (DeepSeek V3.2) for expert-level coding tasks, debugging, and complex problem-solving",
        inputSchema: {
          type: "object" as const,
          properties: {
            query: {
              type: "string",
              description:
                "The question or task to ask the oracle. Include context as needed.",
            },
            context: {
              type: "string",
              description:
                "Optional additional context (code snippets, error messages, problem description)",
            },
            temperature: {
              type: "number",
              description:
                "Temperature for response (0-2). Default 0.7. Lower = more focused, Higher = more creative",
              minimum: 0,
              maximum: 2,
            },
            max_tokens: {
              type: "number",
              description:
                "Maximum tokens in response. Default 4096. Higher = longer responses.",
              minimum: 100,
              maximum: 8000,
            },
          },
          required: ["query"],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  if (request.params.name === "ask_oracle") {
    const input = request.params.arguments as {
      query: string;
      context?: string;
      temperature?: number;
      max_tokens?: number;
    };

    try {
      const systemPrompt = input.context
        ? `You are an expert AI assistant specialized in difficult coding tasks, debugging, and complex problem-solving.\n\nAdditional context:\n${input.context}`
        : "You are an expert AI assistant specialized in difficult coding tasks, debugging, and complex problem-solving.";

      const response = await axios.post(
        `${OPENROUTER_BASE_URL}/chat/completions`,
        {
          model: "deepseek/deepseek-v3.2",
          messages: [
            {
              role: "system",
              content: systemPrompt,
            },
            {
              role: "user",
              content: input.query,
            },
          ],
          temperature: input.temperature ?? 0.7,
          max_tokens: input.max_tokens ?? 4096,
        },
        {
          headers: {
            Authorization: `Bearer ${OPENROUTER_API_KEY}`,
            "HTTP-Referer": "https://claude.ai",
            "X-Title": "Claude Code Oracle",
          },
        }
      );

      const content = response.data.choices[0]?.message?.content;

      if (!content) {
        return {
          content: [
            {
              type: "text",
              text: "Error: No response content from oracle",
            },
          ],
        };
      }

      return {
        content: [
          {
            type: "text",
            text: content,
          },
        ],
      };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error occurred";
      return {
        content: [
          {
            type: "text",
            text: `Oracle error: ${errorMessage}`,
          },
        ],
        isError: true,
      };
    }
  }

  return {
    content: [
      {
        type: "text",
        text: `Unknown tool: ${request.params.name}`,
      },
    ],
    isError: true,
  };
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Oracle MCP server running on stdio");
}

main().catch(console.error);
