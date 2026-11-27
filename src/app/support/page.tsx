import type { Metadata } from 'next';
import { SupportScreen } from '@/components/screens/support-screen';
import { HIIT_FAQS } from '@/data/faqs';
import { buildFaqJsonLd } from '@/lib/json-ld';

export const metadata: Metadata = {
  title: 'Support & FAQ',
  description: 'Keyboard shortcuts, readout modes, account recovery, and skin settings for HIIT Clock.',
  alternates: { canonical: '/support' },
};

export default function SupportPage() {
  const jsonLd = buildFaqJsonLd(HIIT_FAQS);
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <SupportScreen faqs={HIIT_FAQS} />
    </>
  );
}
