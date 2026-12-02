import { getTranslations } from 'next-intl/server';
import { Typography } from '@ashen-contracts/ui';

export default async function PlayPage() {
  const t = await getTranslations('play');

  return (
    <main className="px-4 py-8">
      <Typography variant="h2" as="h1">
        {t('title')}
      </Typography>
      <Typography variant="small" tone="muted" className="mt-1">
        {t('body')}
      </Typography>
    </main>
  );
}
