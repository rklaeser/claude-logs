import { NextRequest } from 'next/server';
import { getConversationById } from '@/lib/logs';
import { successResponse, ApiErrors } from '@/lib/api/responses';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const conversation = getConversationById(id);

    if (!conversation) {
      return ApiErrors.notFound('Conversation');
    }

    return successResponse({ conversation });
  } catch (error) {
    console.error('Failed to load conversation:', error);
    return ApiErrors.internal('Failed to load conversation');
  }
}
