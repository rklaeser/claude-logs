'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface AnalyticsData {
  overview: {
    totalConversations: number;
    totalTurns: number;
    totalTokens: number;
    totalCost: number;
    avgTokensPerConversation: number;
    avgCostPerConversation: number;
    avgTurnsPerConversation: number;
  };
  tokenBreakdown: {
    input: number;
    output: number;
    cacheRead: number;
    cacheCreation: number;
  };
  projectStats: Array<{
    project: string;
    conversationCount: number;
    totalTokens: number;
    totalCost: number;
    averageTurns: number;
  }>;
  modelStats: Array<{
    model: string;
    count: number;
    tokens: number;
  }>;
  dailyBreakdown: Array<{
    date: string;
    conversations: number;
    tokens: number;
    cost: number;
  }>;
}

export default function AnalyticsPage() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const fetchAnalytics = async () => {
    try {
      const response = await fetch('/api/analytics');
      const data = await response.json();

      if (data.success) {
        setAnalytics(data.data);
      } else {
        setError(data.error || 'Failed to load analytics');
      }
    } catch (err) {
      setError('Failed to load analytics');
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
    if (cost >= 100) {
      return `$${cost.toFixed(0)}`;
    }
    if (cost >= 1) {
      return `$${cost.toFixed(2)}`;
    }
    return `$${cost.toFixed(4)}`;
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
        <div className="animate-pulse space-y-6">
          <div className="h-8 bg-muted rounded w-32"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {[1, 2, 3, 4].map(i => (
              <div key={i} className="h-28 bg-muted rounded-lg border border-border"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <Card className="border-red-500/30 bg-red-500/5">
          <CardContent className="p-4">
            <p className="text-red-400 text-sm">{error}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="p-8">
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-foreground text-base mb-2">No analytics data available yet</p>
            <p className="text-muted-foreground text-sm">
              Add conversation logs to the data folder to see analytics.
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold text-foreground tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground mt-1">Token usage and cost analysis</p>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          label="Total Conversations"
          value={analytics.overview.totalConversations}
          subtext={`${analytics.overview.avgTurnsPerConversation} avg turns`}
        />
        <StatCard
          label="Total Tokens"
          value={formatTokens(analytics.overview.totalTokens)}
          subtext={`${formatTokens(analytics.overview.avgTokensPerConversation)} avg/conv`}
        />
        <StatCard
          label="Total Cost"
          value={formatCost(analytics.overview.totalCost)}
          subtext={`${formatCost(analytics.overview.avgCostPerConversation)} avg/conv`}
          variant="success"
        />
        <StatCard
          label="Cache Savings"
          value={formatTokens(analytics.tokenBreakdown.cacheRead)}
          subtext="tokens from cache"
          variant="success"
        />
      </div>

      {/* Token Breakdown */}
      <div>
        <h2 className="text-lg font-medium text-foreground mb-4">Token Breakdown</h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Input Tokens</p>
              <p className="text-2xl font-semibold text-foreground font-mono">
                {formatTokens(analytics.tokenBreakdown.input)}
              </p>
              <TokenBar
                value={analytics.tokenBreakdown.input}
                total={analytics.overview.totalTokens}
                color="bg-blue-500"
              />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Output Tokens</p>
              <p className="text-2xl font-semibold text-foreground font-mono">
                {formatTokens(analytics.tokenBreakdown.output)}
              </p>
              <TokenBar
                value={analytics.tokenBreakdown.output}
                total={analytics.overview.totalTokens}
                color="bg-purple-500"
              />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Cache Creation</p>
              <p className="text-2xl font-semibold text-foreground font-mono">
                {formatTokens(analytics.tokenBreakdown.cacheCreation)}
              </p>
              <TokenBar
                value={analytics.tokenBreakdown.cacheCreation}
                total={analytics.overview.totalTokens}
                color="bg-amber-500"
              />
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-5">
              <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">Cache Read</p>
              <p className="text-2xl font-semibold text-emerald-500 font-mono">
                {formatTokens(analytics.tokenBreakdown.cacheRead)}
              </p>
              <TokenBar
                value={analytics.tokenBreakdown.cacheRead}
                total={analytics.overview.totalTokens}
                color="bg-emerald-500"
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Projects and Models */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cost by Project */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-medium">Cost by Project</CardTitle>
            <CardDescription>Top projects by total cost</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {analytics.projectStats.length === 0 ? (
              <p className="text-muted-foreground text-sm">No project data yet</p>
            ) : (
              analytics.projectStats.slice(0, 8).map((project) => (
                <ProjectBar
                  key={project.project}
                  project={project.project}
                  cost={project.totalCost}
                  conversations={project.conversationCount}
                  maxCost={analytics.projectStats[0].totalCost}
                />
              ))
            )}
          </CardContent>
        </Card>

        {/* Model Usage */}
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-medium">Model Usage</CardTitle>
            <CardDescription>Tokens by model</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {analytics.modelStats.length === 0 ? (
              <p className="text-muted-foreground text-sm">No model data yet</p>
            ) : (
              analytics.modelStats.map((model) => (
                <ModelBar
                  key={model.model}
                  model={getModelShortName(model.model)}
                  fullModel={model.model}
                  tokens={model.tokens}
                  count={model.count}
                  maxTokens={analytics.modelStats[0].tokens}
                />
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Daily Breakdown */}
      {analytics.dailyBreakdown.length > 0 && (
        <Card>
          <CardHeader className="pb-4">
            <CardTitle className="text-base font-medium">Daily Usage (Last 30 Days)</CardTitle>
            <CardDescription>Conversations and cost per day</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {analytics.dailyBreakdown.slice(-14).map((day) => (
                <div key={day.date} className="flex items-center gap-4">
                  <span className="text-xs text-muted-foreground w-20 font-mono">
                    {new Date(day.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  </span>
                  <div className="flex-1 flex items-center gap-2">
                    <div
                      className="h-4 bg-blue-500/50 rounded"
                      style={{
                        width: `${Math.max(2, (day.conversations / Math.max(...analytics.dailyBreakdown.map(d => d.conversations))) * 100)}%`
                      }}
                    />
                    <span className="text-xs text-muted-foreground w-16">
                      {day.conversations} conv
                    </span>
                  </div>
                  <span className="text-xs font-mono text-emerald-500 w-16 text-right">
                    {formatCost(day.cost)}
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function StatCard({
  label,
  value,
  subtext,
  variant = 'default',
}: {
  label: string;
  value: string | number;
  subtext?: string;
  variant?: 'default' | 'success' | 'warning';
}) {
  const variantStyles = {
    default: '',
    success: 'border-emerald-500/20 bg-emerald-500/5',
    warning: 'border-amber-500/20 bg-amber-500/5',
  };

  const valueColors = {
    default: 'text-foreground',
    success: 'text-emerald-500 dark:text-emerald-400',
    warning: 'text-amber-500 dark:text-amber-400',
  };

  return (
    <Card className={variantStyles[variant]}>
      <CardContent className="p-5">
        <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">{label}</p>
        <p className={`text-3xl font-semibold ${valueColors[variant]} font-mono tabular-nums`}>
          {value}
        </p>
        {subtext && (
          <p className="text-xs text-muted-foreground/60 mt-2">{subtext}</p>
        )}
      </CardContent>
    </Card>
  );
}

function TokenBar({
  value,
  total,
  color,
}: {
  value: number;
  total: number;
  color: string;
}) {
  const percentage = total > 0 ? (value / total) * 100 : 0;

  return (
    <div className="mt-3">
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full ${color} rounded-full transition-all duration-500 ease-out`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <p className="text-xs text-muted-foreground/60 mt-1">{percentage.toFixed(1)}% of total</p>
    </div>
  );
}

function ProjectBar({
  project,
  cost,
  conversations,
  maxCost,
}: {
  project: string;
  cost: number;
  conversations: number;
  maxCost: number;
}) {
  const percentage = maxCost > 0 ? (cost / maxCost) * 100 : 0;

  const formatCost = (c: number) => {
    if (c >= 1) return `$${c.toFixed(2)}`;
    return `$${c.toFixed(4)}`;
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="font-normal text-xs">
            {project}
          </Badge>
          <span className="text-xs text-muted-foreground/60">({conversations})</span>
        </div>
        <span className="text-sm font-mono text-emerald-500">{formatCost(cost)}</span>
      </div>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-emerald-500 rounded-full transition-all duration-500 ease-out"
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

function ModelBar({
  model,
  fullModel,
  tokens,
  count,
  maxTokens,
}: {
  model: string;
  fullModel: string;
  tokens: number;
  count: number;
  maxTokens: number;
}) {
  const percentage = maxTokens > 0 ? (tokens / maxTokens) * 100 : 0;

  const formatTokens = (t: number) => {
    if (t >= 1_000_000) return `${(t / 1_000_000).toFixed(2)}M`;
    if (t >= 1_000) return `${(t / 1_000).toFixed(1)}K`;
    return t.toString();
  };

  const getModelColor = (m: string) => {
    if (m.includes('opus')) return 'bg-purple-500';
    if (m.includes('sonnet')) return 'bg-blue-500';
    if (m.includes('haiku')) return 'bg-amber-500';
    return 'bg-gray-500';
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-2">
          <span className="text-sm text-foreground">{model}</span>
          <span className="text-xs text-muted-foreground/60">({count} conv)</span>
        </div>
        <span className="text-sm font-mono text-foreground">{formatTokens(tokens)}</span>
      </div>
      <div className="h-1.5 bg-muted rounded-full overflow-hidden">
        <div
          className={`h-full ${getModelColor(fullModel)} rounded-full transition-all duration-500 ease-out`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}
