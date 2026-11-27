import type { Metadata } from 'next';
import { DetailScreen } from '@/components/screens/detail-screen';
import { calculateTotalSeconds, formatTimeMMSS } from '@/core/timer-math';
import { getPublicTimerServer } from '@/lib/firestore-server';
import { buildTimerJsonLd } from '@/lib/json-ld';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ uid: string; id: string }>;
}): Promise<Metadata> {
  const { uid, id } = await params;
  const timer = await getPublicTimerServer(uid, id);
  if (!timer) return { title: 'Timer' };

  const dur = formatTimeMMSS(calculateTotalSeconds(timer.periods));
  const description =
    timer.description || `${timer.name} — ${dur} interval workout (${timer.periods.length} periods).`;

  return {
    title: timer.name,
    description,
    alternates: { canonical: `/t/${uid}/${id}` },
    openGraph: {
      title: `${timer.name} (${dur})`,
      description,
      ...(timer.file?.downloadURL ? { images: [timer.file.downloadURL] } : {}),
    },
  };
}

export default async function SharedTimerDetailPage({
  params,
}: {
  params: Promise<{ uid: string; id: string }>;
}) {
  const { uid, id } = await params;
  const timer = await getPublicTimerServer(uid, id);
  const jsonLd = timer ? buildTimerJsonLd(timer) : null;

  return (
    <>
      {jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      )}
      <DetailScreen initialTimer={timer} uid={uid} timerId={id} />
    </>
  );
}
