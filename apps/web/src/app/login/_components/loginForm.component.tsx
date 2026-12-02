'use client';

import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { Input, Button, Panel, Typography } from '@ashen-contracts/ui';
import { loginForm } from '../login.schema';
import { login } from '../login.actions';
import { useFormAction } from '@/forms/useFormAction';
import { getSafeRedirect } from '@/routes/routeHelpers';

export function LoginForm() {
  const searchParams = useSearchParams();

  // Two things this form's copy/behavior depends on:
  // - ?registered=true  → the user just created an account, greet them accordingly
  // - ?redirect=/some/path → they were bounced here from a protected route;
  //   send them back there after a successful login instead of the default.
  const registered = searchParams.get('registered') === 'true';
  const safeRedirect = getSafeRedirect(searchParams.get('redirect'));

  const t = useTranslations('auth.login');
  const { formAction, onSubmit, isPending, values, fieldError, error } =
    useFormAction(login, loginForm);

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <Panel ornate className="w-full max-w-md p-8">
        <div className="mb-6 text-center">
          <Typography variant="h2" as="h1" className="mb-2">
            {registered ? t('registeredTitle') : t('unauthorizedTitle')}
          </Typography>
          <Typography tone="muted">
            {registered ? t('registeredBody') : t('unauthorizedBody')}
          </Typography>
        </div>

        <form
          action={formAction}
          onSubmit={onSubmit}
          className="flex flex-col gap-5"
        >
          <input type="hidden" name="redirect" value={safeRedirect ?? ''} />
          <Input
            label={t('emailLabel')}
            name="email"
            type="email"
            autoComplete="email"
            defaultValue={values.email}
            error={fieldError('email')}
          />
          <Input
            label={t('passwordLabel')}
            name="password"
            type="password"
            autoComplete="current-password"
            error={fieldError('password')}
          />

          {error && (
            <Typography variant="small" tone="error">
              {error}
            </Typography>
          )}

          <Button type="submit" disabled={isPending} className="mt-2">
            {isPending ? t('submitting') : t('submit')}
          </Button>
        </form>
      </Panel>
    </main>
  );
}
