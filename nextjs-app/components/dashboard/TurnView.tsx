'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

interface ConversationTurn {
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

interface TurnViewProps {
  turn: ConversationTurn;
  index: number;
}

export default function TurnView({ turn, index }: TurnViewProps) {
  const [showThinking, setShowThinking] = useState(false);
  const [showToolDetails, setShowToolDetails] = useState<Record<number, boolean>>({});

  const formatTokens = (tokens: number) => {
    if (tokens >= 1_000) {
      return `${(tokens / 1_000).toFixed(1)}K`;
    }
    return tokens.toString();
  };

  const toggleToolDetails = (toolIndex: number) => {
    setShowToolDetails(prev => ({
      ...prev,
      [toolIndex]: !prev[toolIndex],
    }));
  };

  if (turn.type === 'user') {
    return (
      <div className="flex gap-4 py-4">
        <div className="flex-shrink-0 w-8 h-8 rounded-full bg-blue-500/20 text-blue-500 flex items-center justify-center text-sm font-medium">
          U
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm font-medium text-foreground">You</span>
            <span className="text-xs text-muted-foreground">
              {new Date(turn.timestamp).toLocaleTimeString()}
            </span>
          </div>
          <div className="text-sm text-foreground whitespace-pre-wrap">
            {turn.content}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex gap-4 py-4">
      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-500/20 text-amber-500 flex items-center justify-center text-sm font-medium">
        C
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1">
          <span className="text-sm font-medium text-foreground">Claude</span>
          <span className="text-xs text-muted-foreground">
            {new Date(turn.timestamp).toLocaleTimeString()}
          </span>
          {turn.tokens && (
            <Badge variant="outline" className="text-xs font-mono">
              {formatTokens(turn.tokens.total)} tokens
            </Badge>
          )}
          {turn.model && (
            <Badge variant="secondary" className="text-xs">
              {turn.model.includes('opus') ? 'Opus' : turn.model.includes('sonnet') ? 'Sonnet' : 'Haiku'}
            </Badge>
          )}
        </div>

        {/* Thinking block */}
        {turn.thinkingContent && (
          <div className="mb-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowThinking(!showThinking)}
              className="text-xs text-muted-foreground hover:text-foreground px-2 h-6"
            >
              {showThinking ? '▼' : '▶'} Thinking
              <span className="ml-1 text-muted-foreground/60">
                ({turn.thinkingContent.length.toLocaleString()} chars)
              </span>
            </Button>
            {showThinking && (
              <Card className="mt-2 bg-muted/30">
                <CardContent className="p-3">
                  <pre className="text-xs text-muted-foreground whitespace-pre-wrap font-mono overflow-x-auto">
                    {turn.thinkingContent}
                  </pre>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Main content */}
        {turn.content && (
          <div className="text-sm text-foreground whitespace-pre-wrap mb-3">
            {turn.content}
          </div>
        )}

        {/* Tool calls */}
        {turn.toolCalls && turn.toolCalls.length > 0 && (
          <div className="space-y-2">
            {turn.toolCalls.map((tool, toolIndex) => (
              <div key={toolIndex} className="border border-border rounded-lg overflow-hidden">
                <button
                  onClick={() => toggleToolDetails(toolIndex)}
                  className="w-full flex items-center justify-between px-3 py-2 bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Badge variant="outline" className="text-xs font-mono">
                      {tool.name}
                    </Badge>
                    {tool.isError && (
                      <Badge variant="destructive" className="text-xs">
                        Error
                      </Badge>
                    )}
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {showToolDetails[toolIndex] ? '▼' : '▶'}
                  </span>
                </button>
                {showToolDetails[toolIndex] && (
                  <div className="p-3 border-t border-border">
                    <div className="mb-2">
                      <span className="text-xs text-muted-foreground font-medium">Input:</span>
                      <pre className="mt-1 text-xs text-foreground bg-muted/30 p-2 rounded overflow-x-auto">
                        {JSON.stringify(tool.input, null, 2)}
                      </pre>
                    </div>
                    {tool.result && (
                      <div>
                        <span className="text-xs text-muted-foreground font-medium">Result:</span>
                        <pre className="mt-1 text-xs text-foreground bg-muted/30 p-2 rounded overflow-x-auto max-h-48">
                          {tool.result.substring(0, 2000)}
                          {tool.result.length > 2000 && '...'}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
