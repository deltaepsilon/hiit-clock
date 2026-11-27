import { BuilderScreen } from '@/components/screens/builder-screen';
import { SHARED_USER } from '@/core/types';

export default async function EditTimerPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; userId?: string; isOwned?: string }>;
}) {
  const { id, userId = SHARED_USER, isOwned } = await searchParams;
  return (
    <BuilderScreen
      mode="edit"
      timerId={id}
      userId={userId}
      isOwnedParam={isOwned === 'true'}
    />
  );
}
