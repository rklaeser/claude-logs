'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { formatCompactDate } from '@/lib/date-utils';

interface ConversationSummary {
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

export default function ConversationList() {
  const router = useRouter();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [projects, setProjects] = useState<string[]>([]);
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchConversations();
  }, [selectedProject]);

  const fetchConversations = async () => {
    try {
      setLoading(true);
      const url = selectedProject
        ? `/api/conversations?project=${encodeURIComponent(selectedProject)}`
        : '/api/conversations';
      const response = await fetch(url);
      const data = await response.json();

      if (data.success) {
        setConversations(data.data.conversations);
        setProjects(data.data.projects);
      } else {
        setError(data.error || 'Failed to load conversations');
      }
    } catch (err) {
      setError('Failed to load conversations');
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const formatTokens = (tokens: number) => {
    if (tokens >= 1_000_000) {
      return `${(tokens / 1_000_000).toFixed(1)}M`;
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

  const getModelBadgeVariant = (model: string) => {
    if (model.includes('opus')) return 'default';
    if (model.includes('sonnet')) return 'secondary';
    if (model.includes('haiku')) return 'outline';
    return 'secondary';
  };

  const getModelShortName = (model: string) => {
    if (model.includes('opus-4-5')) return 'Opus 4.5';
    if (model.includes('sonnet-4-5')) return 'Sonnet 4.5';
    if (model.includes('sonnet-3-5')) return 'Sonnet 3.5';
    if (model.includes('haiku')) return 'Haiku';
    return model.split('-').slice(0, 2).join(' ');
  };

  if (loading) {
    return (
      <div className="p-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-48"></div>
          <div className="h-12 bg-muted rounded"></div>
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="h-16 bg-muted rounded"></div>
          ))}
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <div className="rounded-lg border border-red-500/30 bg-red-500/5 p-4">
          <p className="text-red-400 text-sm">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">Conversations</h1>
          <p className="text-sm text-muted-foreground mt-1">
            {conversations.length} conversation{conversations.length !== 1 ? 's' : ''} loaded
          </p>
        </div>

        {/* Project Filter */}
        <div className="flex items-center gap-2">
          <Button
            variant={selectedProject === null ? 'default' : 'outline'}
            size="sm"
            onClick={() => setSelectedProject(null)}
          >
            All Projects
          </Button>
          {projects.slice(0, 5).map(project => (
            <Button
              key={project}
              variant={selectedProject === project ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedProject(project)}
            >
              {project}
            </Button>
          ))}
          {projects.length > 5 && (
            <Badge variant="secondary" className="text-xs">
              +{projects.length - 5} more
            </Badge>
          )}
        </div>
      </div>

      {/* Table */}
      {conversations.length === 0 ? (
        <div className="rounded-lg border border-border p-8 text-center">
          <p className="text-foreground text-base mb-2">No conversations found</p>
          <p className="text-muted-foreground text-sm">
            Add JSONL log files to the <code className="bg-muted px-1.5 py-0.5 rounded">data/</code> folder to see them here.
          </p>
        </div>
      ) : (
        <div className="border border-border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[140px]">Date</TableHead>
                <TableHead className="w-[120px]">Project</TableHead>
                <TableHead>Summary</TableHead>
                <TableHead className="w-[80px] text-right">Turns</TableHead>
                <TableHead className="w-[100px] text-right">Tokens</TableHead>
                <TableHead className="w-[80px] text-right">Cost</TableHead>
                <TableHead className="w-[100px]">Model</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {conversations.map(conv => (
                <TableRow
                  key={conv.id}
                  className="cursor-pointer hover:bg-muted/50"
                  onClick={() => router.push(`/dashboard/conversations/${conv.id}`)}
                >
                  <TableCell className="font-mono text-xs text-muted-foreground">
                    {formatCompactDate(conv.startTime)}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className="font-normal">
                      {conv.project}
                    </Badge>
                  </TableCell>
                  <TableCell className="max-w-[400px] truncate text-foreground">
                    {conv.summary}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {conv.turnCount}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {formatTokens(conv.totalTokens)}
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm text-emerald-500">
                    {formatCost(conv.estimatedCost)}
                  </TableCell>
                  <TableCell>
                    <Badge variant={getModelBadgeVariant(conv.model)} className="text-xs font-normal">
                      {getModelShortName(conv.model)}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
