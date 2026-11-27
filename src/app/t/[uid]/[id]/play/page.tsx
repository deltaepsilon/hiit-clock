import { PlayerScreen } from '@/components/screens/player-screen';
import { getPublicTimerServer } from '@/lib/firestore-server';

export default async function SharedTimerPlayPage({
  params,
}: {
  params: Promise<{ uid: string; id: string }>;
}) {
  const { uid, id } = await params;
  const timer = await getPublicTimerServer(uid, id);
  return <PlayerScreen initialTimer={timer} uid={uid} timerId={id} />;
}
