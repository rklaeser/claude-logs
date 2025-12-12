import fs from 'fs';
import path from 'path';
import { parseJSONL, entriesToConversation } from './parser';
import { Conversation, ConversationSummary } from './types';

const DATA_DIR = path.join(process.cwd(), 'data');

/**
 * Get all project directories in the data folder
 */
export function getProjectDirectories(): string[] {
  if (!fs.existsSync(DATA_DIR)) {
    return [];
  }

  return fs.readdirSync(DATA_DIR).filter(name => {
    const fullPath = path.join(DATA_DIR, name);
    return fs.statSync(fullPath).isDirectory();
  });
}

/**
 * Get all JSONL files in a directory
 */
function getJSONLFiles(dirPath: string): string[] {
  if (!fs.existsSync(dirPath)) {
    return [];
  }

  return fs.readdirSync(dirPath)
    .filter(name => name.endsWith('.jsonl'))
    .map(name => path.join(dirPath, name));
}

/**
 * Load a single conversation from a JSONL file
 */
export function loadConversation(filePath: string): Conversation | null {
  try {
    const content = fs.readFileSync(filePath, 'utf-8');
    const entries = parseJSONL(content);
    return entriesToConversation(entries, filePath);
  } catch (error) {
    console.error(`Failed to load conversation from ${filePath}:`, error);
    return null;
  }
}

/**
 * Load all conversations from the data directory
 */
export function loadAllConversations(): Conversation[] {
  const conversations: Conversation[] = [];
  const projectDirs = getProjectDirectories();

  for (const projectDir of projectDirs) {
    const dirPath = path.join(DATA_DIR, projectDir);
    const files = getJSONLFiles(dirPath);

    for (const filePath of files) {
      // Skip agent files for now (sub-conversations)
      if (path.basename(filePath).startsWith('agent-')) {
        continue;
      }

      const conversation = loadConversation(filePath);
      if (conversation) {
        conversations.push(conversation);
      }
    }
  }

  // Sort by start time descending (newest first)
  conversations.sort((a, b) =>
    new Date(b.startTime).getTime() - new Date(a.startTime).getTime()
  );

  return conversations;
}

/**
 * Get conversation summaries (lighter weight for list view)
 */
export function getConversationSummaries(): ConversationSummary[] {
  const conversations = loadAllConversations();

  return conversations.map(conv => ({
    id: conv.id,
    sessionId: conv.sessionId,
    project: conv.project,
    summary: conv.summary,
    startTime: conv.startTime,
    turnCount: conv.turns.length,
    totalTokens: conv.totalTokens.total,
    estimatedCost: conv.estimatedCost,
    model: conv.model,
  }));
}

/**
 * Get a single conversation by ID
 */
export function getConversationById(id: string): Conversation | null {
  const conversations = loadAllConversations();
  return conversations.find(c => c.id === id) || null;
}

/**
 * Get conversations filtered by project
 */
export function getConversationsByProject(project: string): Conversation[] {
  const conversations = loadAllConversations();
  return conversations.filter(c => c.project === project);
}

/**
 * Get unique project names
 */
export function getUniqueProjects(): string[] {
  const conversations = loadAllConversations();
  const projects = new Set(conversations.map(c => c.project));
  return Array.from(projects).sort();
}
