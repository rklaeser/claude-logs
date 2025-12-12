'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import TurnView from './TurnView';
import { formatCompactDate } from '@/lib/date-utils';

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

interface Conversation {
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

interface ConversationDetailProps {
  conversationId: string;
}

export default function ConversationDetail({ conversationId }: ConversationDetailProps) {
  const router = useRouter();
  const [conversation, setConversation] = useState<Conversation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchConversation();
  }, [conversationId]);

  const fetchConversation = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/conversations/${conversationId}`);
      const data = await response.json();

      if (data.success) {
        setConversation(data.data.conversation);
      } else {
        setError(data.error || 'Failed to load conversation');
      }
    } catch (err) {
      setError('Failed to load conversation');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatTokens = (tokens: number) => {
    if (tokens >= 1_000_000) {
      return `${(tokens / 1_000_000).toFixed(2)}M`;
    }
    if (tokens >= 1_000) {
      return `${(tokens / 1_000).toFixed(1)}K`;
    }
    return tokens.toString();
  };

  const formatCost = (cost: number) => {
    if (cost < 0.01) {
      return `$${cost.toFixed(4)}`;
    }
    return `$${cost.toFixed(2)}`;
  };

  if (loading) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-64"></div>
          <div className="h-4 bg-muted rounded w-48"></div>
          <div className="space-y-4 mt-8">
            {[1, 2, 3].map(i => (
              <div key={i} className="h-24 bg-muted rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error || !conversation) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <Button variant="ghost" onClick={() => router.back()} className="mb-4">
          ← Back
        </Button>
        <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-4">
          <p className="text-red-400 text-sm">{error || 'Conversation not found'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      {/* Back button */}
      <Button variant="ghost" onClick={() => router.back()} className="mb-4">
        ← Back to Conversations
      </Button>

      {/* Header */}
      <div className="mb-6">
        <h1 className="text-xl font-semibold text-foreground tracking-tight mb-2">
          {conversation.summary}
        </h1>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          <Badge variant="outline">{conversation.project}</Badge>
          <span>{formatCompactDate(conversation.startTime)}</span>
          {conversation.gitBranch && (
            <span className="font-mono text-xs">
              {conversation.gitBranch}
            </span>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Turns</p>
            <p className="text-2xl font-semibold font-mono">{conversation.turns.length}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Total Tokens</p>
            <p className="text-2xl font-semibold font-mono">{formatTokens(conversation.totalTokens.total)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Cost</p>
            <p className="text-2xl font-semibold font-mono text-emerald-500">{formatCost(conversation.estimatedCost)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground mb-1">Cache Hits</p>
            <p className="text-2xl font-semibold font-mono">{formatTokens(conversation.totalTokens.cacheRead)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Token Breakdown */}
      <Card className="mb-8">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">Token Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground text-xs">Input</p>
              <p className="font-mono">{formatTokens(conversation.totalTokens.input)}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Output</p>
              <p className="font-mono">{formatTokens(conversation.totalTokens.output)}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Cache Creation</p>
              <p className="font-mono">{formatTokens(conversation.totalTokens.cacheCreation)}</p>
            </div>
            <div>
              <p className="text-muted-foreground text-xs">Cache Read</p>
              <p className="font-mono text-emerald-500">{formatTokens(conversation.totalTokens.cacheRead)}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Conversation Turns */}
      <div className="border border-border rounded-lg">
        <div className="px-4 py-3 border-b border-border bg-muted/30">
          <h2 className="text-sm font-medium">Conversation</h2>
        </div>
        <div className="divide-y divide-border px-4">
          {conversation.turns.map((turn, index) => (
            <TurnView key={turn.id} turn={turn} index={index} />
          ))}
        </div>
      </div>
    </div>
  );
}
