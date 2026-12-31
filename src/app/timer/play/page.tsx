import type { Metadata } from 'next';
import { PlayerScreen } from '@/components/screens/player-screen';
import { SHARED_USER } from '@/core/types';
import { getPublicTimerServer } from '@/lib/firestore-server';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; userId?: string }>;
}): Promise<Metadata> {
  const { id, userId = SHARED_USER } = await searchParams;
  return id ? { alternates: { canonical: `/t/${userId}/${id}` } } : {};
}

export default async function LegacyTimerPlayPage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string; userId?: string }>;
}) {
  const { id = '', userId = SHARED_USER } = await searchParams;
  const timer = id ? await getPublicTimerServer(userId, id) : null;
  return <PlayerScreen initialTimer={timer} uid={userId} timerId={id} />;
}
