'use client';

import { useTranslations } from 'next-intl';
import { Input, Button, Panel } from '@ashen-contracts/ui';
import { register } from '../register.actions';
import { registerForm } from '../register.schema';
import { useFormAction } from '@/forms/useFormAction';

export function RegisterForm() {
  const t = useTranslations('auth.register');
  const { formAction, onSubmit, isPending, values, fieldError, error } =
    useFormAction(register, registerForm);

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <Panel ornate className="w-full max-w-md p-8">
        <h1 className="mb-6 text-center font-heading text-h2 text-ink">
          {t('title')}
        </h1>
        <form
          action={formAction}
          onSubmit={onSubmit}
          className="flex flex-col gap-5"
        >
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
            autoComplete="new-password"
            error={fieldError('password')}
          />
          <Input
            label={t('confirmPasswordLabel')}
            name="confirmPassword"
            type="password"
            autoComplete="new-password"
            error={fieldError('confirmPassword')}
          />

          {error && <p className="text-small text-error">{error}</p>}

          <Button type="submit" disabled={isPending} className="mt-2">
            {isPending ? t('submitting') : t('submit')}
          </Button>
        </form>
      </Panel>
    </main>
  );
}
