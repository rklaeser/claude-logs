import { loadAllConversations, getUniqueProjects } from '@/lib/logs';
import { successResponse, ApiErrors } from '@/lib/api/responses';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const conversations = loadAllConversations();
    const projects = getUniqueProjects();

    // Aggregate analytics
    const totalConversations = conversations.length;
    const totalTurns = conversations.reduce((sum, c) => sum + c.turns.length, 0);
    const totalTokens = conversations.reduce((sum, c) => sum + c.totalTokens.total, 0);
    const totalCost = conversations.reduce((sum, c) => sum + c.estimatedCost, 0);

    // Tokens breakdown
    const inputTokens = conversations.reduce((sum, c) => sum + c.totalTokens.input, 0);
    const outputTokens = conversations.reduce((sum, c) => sum + c.totalTokens.output, 0);
    const cacheReadTokens = conversations.reduce((sum, c) => sum + c.totalTokens.cacheRead, 0);
    const cacheCreationTokens = conversations.reduce((sum, c) => sum + c.totalTokens.cacheCreation, 0);

    // Per-project breakdown
    const projectStats = projects.map(project => {
      const projectConversations = conversations.filter(c => c.project === project);
      return {
        project,
        conversationCount: projectConversations.length,
        totalTokens: projectConversations.reduce((sum, c) => sum + c.totalTokens.total, 0),
        totalCost: projectConversations.reduce((sum, c) => sum + c.estimatedCost, 0),
        averageTurns: projectConversations.length > 0
          ? Math.round(projectConversations.reduce((sum, c) => sum + c.turns.length, 0) / projectConversations.length)
          : 0,
      };
    }).sort((a, b) => b.totalCost - a.totalCost);

    // Model usage breakdown
    const modelCounts: Record<string, number> = {};
    const modelTokens: Record<string, number> = {};
    for (const conv of conversations) {
      modelCounts[conv.model] = (modelCounts[conv.model] || 0) + 1;
      modelTokens[conv.model] = (modelTokens[conv.model] || 0) + conv.totalTokens.total;
    }

    const modelStats = Object.entries(modelCounts).map(([model, count]) => ({
      model,
      count,
      tokens: modelTokens[model] || 0,
    })).sort((a, b) => b.tokens - a.tokens);

    // Daily breakdown (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const dailyStats: Record<string, { conversations: number; tokens: number; cost: number }> = {};
    for (const conv of conversations) {
      const date = new Date(conv.startTime);
      if (date >= thirtyDaysAgo) {
        const dateKey = date.toISOString().split('T')[0];
        if (!dailyStats[dateKey]) {
          dailyStats[dateKey] = { conversations: 0, tokens: 0, cost: 0 };
        }
        dailyStats[dateKey].conversations++;
        dailyStats[dateKey].tokens += conv.totalTokens.total;
        dailyStats[dateKey].cost += conv.estimatedCost;
      }
    }

    const dailyBreakdown = Object.entries(dailyStats)
      .map(([date, stats]) => ({ date, ...stats }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Average stats
    const avgTokensPerConversation = totalConversations > 0
      ? Math.round(totalTokens / totalConversations)
      : 0;
    const avgCostPerConversation = totalConversations > 0
      ? totalCost / totalConversations
      : 0;
    const avgTurnsPerConversation = totalConversations > 0
      ? Math.round(totalTurns / totalConversations)
      : 0;

    return successResponse({
      overview: {
        totalConversations,
        totalTurns,
        totalTokens,
        totalCost,
        avgTokensPerConversation,
        avgCostPerConversation,
        avgTurnsPerConversation,
      },
      tokenBreakdown: {
        input: inputTokens,
        output: outputTokens,
        cacheRead: cacheReadTokens,
        cacheCreation: cacheCreationTokens,
      },
      projectStats,
      modelStats,
      dailyBreakdown,
    });
  } catch (error) {
    console.error('Failed to compute analytics:', error);
    return ApiErrors.internal('Failed to compute analytics');
  }
}
