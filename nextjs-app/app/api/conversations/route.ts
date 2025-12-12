import { NextRequest } from 'next/server';
import { getConversationSummaries, getUniqueProjects } from '@/lib/logs';
import { successResponse, ApiErrors } from '@/lib/api/responses';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const project = searchParams.get('project');

    let summaries = getConversationSummaries();

    // Filter by project if specified
    if (project) {
      summaries = summaries.filter(s => s.project === project);
    }

    const projects = getUniqueProjects();

    return successResponse({
      conversations: summaries,
      projects,
      total: summaries.length,
    });
  } catch (error) {
    console.error('Failed to load conversations:', error);
    return ApiErrors.internal('Failed to load conversations');
  }
}
