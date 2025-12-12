import {
  LogEntry,
  Conversation,
  ConversationTurn,
  MessageContent,
  AssistantMessage,
  calculateCost,
} from './types';

/**
 * Parse a JSONL file content into log entries
 */
export function parseJSONL(content: string): LogEntry[] {
  const lines = content.split('\n').filter(line => line.trim());
  const entries: LogEntry[] = [];

  for (const line of lines) {
    try {
      const entry = JSON.parse(line) as LogEntry;
      entries.push(entry);
    } catch (e) {
      console.warn('Failed to parse line:', line.substring(0, 100), e);
    }
  }

  return entries;
}

/**
 * Extract text content from message content array (for assistant messages)
 */
function extractTextContent(content: MessageContent[] | string): string {
  if (typeof content === 'string') return content;

  return content
    .filter((c): c is { type: 'text'; text: string } => c.type === 'text')
    .map(c => c.text)
    .join('\n');
}

/**
 * Extract user content from message content array
 * Handles text and image types, skips tool_result (automated responses)
 */
function extractUserContent(content: MessageContent[] | string): string {
  if (typeof content === 'string') return content;

  const parts: string[] = [];

  for (const item of content) {
    if (item.type === 'text' && 'text' in item) {
      parts.push(item.text);
    } else if (item.type === 'image') {
      parts.push('[Image]');
    }
    // Skip tool_result - these are automated system responses, not user input
  }

  return parts.join('\n');
}

/**
 * Extract thinking content from message content array
 */
function extractThinkingContent(content: MessageContent[]): string | undefined {
  const thinking = content
    .filter((c): c is { type: 'thinking'; thinking: string } => c.type === 'thinking')
    .map(c => c.thinking)
    .join('\n');

  return thinking || undefined;
}

/**
 * Extract tool calls from message content array
 */
function extractToolCalls(content: MessageContent[]): ConversationTurn['toolCalls'] {
  const toolUses = content.filter(
    (c): c is { type: 'tool_use'; id: string; name: string; input: Record<string, unknown> } =>
      c.type === 'tool_use'
  );

  if (toolUses.length === 0) return undefined;

  return toolUses.map(tool => ({
    name: tool.name,
    input: tool.input,
  }));
}

/**
 * Convert log entries into a structured conversation
 */
export function entriesToConversation(
  entries: LogEntry[],
  filePath: string
): Conversation | null {
  // Find summary entry
  const summaryEntry = entries.find(e => e.type === 'summary');
  const summary = summaryEntry?.summary || 'Untitled Conversation';

  // Find the first user/assistant entry for metadata
  const firstEntry = entries.find(e => e.type === 'user' || e.type === 'assistant');
  if (!firstEntry) return null;

  const sessionId = firstEntry.sessionId || '';
  const projectPath = firstEntry.cwd || '';
  const project = extractProjectName(projectPath);
  const gitBranch = firstEntry.gitBranch;
  const version = firstEntry.version;

  // Build turns from entries
  const turns: ConversationTurn[] = [];
  let totalTokens = { input: 0, output: 0, cacheCreation: 0, cacheRead: 0, total: 0 };
  let model = 'unknown';
  let lastTimestamp = '';

  // Group assistant entries by requestId to combine split messages
  const processedRequestIds = new Set<string>();

  for (const entry of entries) {
    if (entry.type === 'user' && entry.message?.role === 'user') {
      const content = extractUserContent(entry.message.content as MessageContent[] | string);

      // Skip if content is empty (was only tool_result entries)
      if (!content.trim()) {
        continue;
      }

      turns.push({
        id: entry.uuid || `turn-${turns.length}`,
        timestamp: entry.timestamp || '',
        type: 'user',
        content,
      });
      lastTimestamp = entry.timestamp || lastTimestamp;
    } else if (entry.type === 'assistant' && entry.message?.role === 'assistant') {
      // Skip if we already processed this request (split messages)
      if (entry.requestId && processedRequestIds.has(entry.requestId)) {
        continue;
      }
      if (entry.requestId) {
        processedRequestIds.add(entry.requestId);
      }

      const msg = entry.message as AssistantMessage;
      const content = extractTextContent(msg.content);
      const thinkingContent = extractThinkingContent(msg.content);
      const toolCalls = extractToolCalls(msg.content);

      // Extract token usage
      let tokens: ConversationTurn['tokens'];
      if (msg.usage) {
        const u = msg.usage;
        tokens = {
          input: u.input_tokens || 0,
          output: u.output_tokens || 0,
          cacheCreation: u.cache_creation_input_tokens || 0,
          cacheRead: u.cache_read_input_tokens || 0,
          total: (u.input_tokens || 0) + (u.output_tokens || 0),
        };
        totalTokens.input += tokens.input;
        totalTokens.output += tokens.output;
        totalTokens.cacheCreation += tokens.cacheCreation;
        totalTokens.cacheRead += tokens.cacheRead;
        totalTokens.total += tokens.total;
      }

      if (msg.model) {
        model = msg.model;
      }

      // Only add if there's actual content
      if (content || toolCalls?.length) {
        turns.push({
          id: entry.uuid || `turn-${turns.length}`,
          timestamp: entry.timestamp || '',
          type: 'assistant',
          content,
          thinkingContent,
          toolCalls,
          tokens,
          model: msg.model,
        });
      }
      lastTimestamp = entry.timestamp || lastTimestamp;
    }
  }

  if (turns.length === 0) return null;

  const startTime = turns[0]?.timestamp || '';
  const endTime = lastTimestamp || turns[turns.length - 1]?.timestamp || '';

  // Generate a unique ID from file path
  const id = filePath.replace(/[^a-zA-Z0-9]/g, '-').replace(/-+/g, '-');

  return {
    id,
    sessionId,
    project,
    projectPath,
    summary,
    startTime,
    endTime,
    turns,
    totalTokens,
    estimatedCost: calculateCost(totalTokens, model),
    model,
    gitBranch,
    version,
  };
}

/**
 * Extract project name from path
 * e.g., /Users/reed/Code/onlook -> onlook
 */
function extractProjectName(path: string): string {
  if (!path) return 'Unknown Project';
  const parts = path.split('/').filter(Boolean);
  return parts[parts.length - 1] || 'Unknown Project';
}
