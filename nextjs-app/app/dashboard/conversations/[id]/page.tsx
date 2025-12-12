import ConversationDetail from '@/components/dashboard/ConversationDetail';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function ConversationPage({ params }: Props) {
  const { id } = await params;
  return <ConversationDetail conversationId={id} />;
}
