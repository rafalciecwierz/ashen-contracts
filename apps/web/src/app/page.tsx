import Image from 'next/image';
import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Button, Typography } from '@ashen-contracts/ui';
import { AppPaths } from '@/routes/routes';
import { Embers } from './_components/embers.component';
import logo from '../../public/brand/logo-start.jpg';

export default async function Home() {
  const t = await getTranslations('home');

  return (
    <main className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4 pt-10 pb-14">
      <Embers />
      <h1 className="relative w-full max-w-[1100px]">
        <Image
          src={logo}
          alt={t('title')}
          priority
          sizes="(max-width: 1100px) 100vw, 1100px"
          className="h-auto w-full mask-[radial-gradient(closest-side,#000_55%,transparent_100%)] motion-safe:animate-breathe"
        />
      </h1>
      <Typography className="relative -mt-2.5 max-w-[34em] text-center italic [text-shadow:0_2px_6px_#000]">
        {t('tagline')}
      </Typography>
      <div className="relative mt-8 flex flex-wrap justify-center gap-4">
        <Button asChild>
          <Link href={AppPaths.register}>{t('start')}</Link>
        </Button>
        <Button asChild variant="secondary">
          <Link href={AppPaths.login}>{t('login')}</Link>
        </Button>
      </div>
    </main>
  );
}
