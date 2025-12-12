// Types for Claude Code conversation logs

export interface TokenUsage {
  input_tokens: number;
  output_tokens: number;
  cache_creation_input_tokens?: number;
  cache_read_input_tokens?: number;
  cache_creation?: {
    ephemeral_5m_input_tokens: number;
    ephemeral_1h_input_tokens: number;
  };
  service_tier?: string;
}

export interface ThinkingContent {
  type: 'thinking';
  thinking: string;
  signature?: string;
}

export interface TextContent {
  type: 'text';
  text: string;
}

export interface ToolUseContent {
  type: 'tool_use';
  id: string;
  name: string;
  input: Record<string, unknown>;
}

export interface ToolResultContent {
  type: 'tool_result';
  tool_use_id: string;
  content: string | Array<{ type: string; text?: string }>;
  is_error?: boolean;
}

export interface ImageContent {
  type: 'image';
  source: {
    type: string;
    media_type: string;
    data: string;
  };
}

export type MessageContent = ThinkingContent | TextContent | ToolUseContent | ToolResultContent | ImageContent;

export interface UserMessage {
  role: 'user';
  content: string | MessageContent[];
}

export interface AssistantMessage {
  role: 'assistant';
  model?: string;
  id?: string;
  type?: 'message';
  content: MessageContent[];
  stop_reason?: string | null;
  stop_sequence?: string | null;
  usage?: TokenUsage;
}

export interface LogEntry {
  type: 'user' | 'assistant' | 'tool_use' | 'tool_result' | 'summary' | 'file-history-snapshot';
  uuid?: string;
  parentUuid?: string | null;
  sessionId?: string;
  timestamp?: string;
  message?: UserMessage | AssistantMessage;
  cwd?: string;
  version?: string;
  gitBranch?: string;
  requestId?: string;
  isSidechain?: boolean;
  userType?: string;
  thinkingMetadata?: {
    level: string;
    disabled: boolean;
    triggers: string[];
  };
  // Summary type
  summary?: string;
  leafUuid?: string;
  // File history snapshot type
  snapshot?: {
    messageId: string;
    trackedFileBackups: Record<string, unknown>;
    timestamp: string;
  };
  isSnapshotUpdate?: boolean;
  messageId?: string;
}

export interface ConversationTurn {
  id: string;
  timestamp: string;
  type: 'user' | 'assistant';
  content: string;
  thinkingContent?: string;
  toolCalls?: Array<{
    name: string;
    input: Record<string, unknown>;
    result?: string;
    isError?: boolean;
  }>;
  tokens?: {
    input: number;
    output: number;
    cacheCreation: number;
    cacheRead: number;
    total: number;
  };
  model?: string;
}

export interface Conversation {
  id: string;
  sessionId: string;
  project: string;
  projectPath: string;
  summary: string;
  startTime: string;
  endTime: string;
  turns: ConversationTurn[];
  totalTokens: {
    input: number;
    output: number;
    cacheCreation: number;
    cacheRead: number;
    total: number;
  };
  estimatedCost: number;
  model: string;
  gitBranch?: string;
  version?: string;
}

export interface ConversationSummary {
  id: string;
  sessionId: string;
  project: string;
  summary: string;
  startTime: string;
  turnCount: number;
  totalTokens: number;
  estimatedCost: number;
  model: string;
}

// Pricing per 1M tokens (as of late 2024)
export const MODEL_PRICING: Record<string, { input: number; output: number; cacheRead: number }> = {
  'claude-sonnet-4-5-20250929': { input: 3, output: 15, cacheRead: 0.30 },
  'claude-opus-4-5-20251101': { input: 15, output: 75, cacheRead: 1.50 },
  'claude-3-5-sonnet-20241022': { input: 3, output: 15, cacheRead: 0.30 },
  'claude-3-5-haiku-20241022': { input: 0.80, output: 4, cacheRead: 0.08 },
  // Default fallback
  'default': { input: 3, output: 15, cacheRead: 0.30 },
};

export function calculateCost(tokens: Conversation['totalTokens'], model: string): number {
  const pricing = MODEL_PRICING[model] || MODEL_PRICING['default'];
  const inputCost = (tokens.input / 1_000_000) * pricing.input;
  const outputCost = (tokens.output / 1_000_000) * pricing.output;
  const cacheReadCost = (tokens.cacheRead / 1_000_000) * pricing.cacheRead;
  // Cache creation is charged at input price
  const cacheCreationCost = (tokens.cacheCreation / 1_000_000) * pricing.input;
  return inputCost + outputCost + cacheReadCost + cacheCreationCost;
}
