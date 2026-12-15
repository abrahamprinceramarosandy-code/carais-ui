import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { type PasswordStrengthLevel, passwordStrength } from '@/shared/lib/password-strength';

const SEGMENT_COLORS: Record<PasswordStrengthLevel, string> = {
  tooShort: 'bg-border',
  weak: 'bg-danger',
  fair: 'bg-warning',
  good: 'bg-success',
  strong: 'bg-success',
};

export function PasswordStrengthMeter({ password }: { password: string }) {
  const { t } = useTranslation('auth');
  if (!password) return null;
  const { level, score } = passwordStrength(password);

  return (
    <div className="flex flex-col gap-1.5" aria-live="polite">
      <div className="grid grid-cols-4 gap-1" aria-hidden>
        {[1, 2, 3, 4].map((segment) => (
          <span
            key={segment}
            className={cn('h-1 rounded-full', segment <= score ? SEGMENT_COLORS[level] : 'bg-border')}
          />
        ))}
      </div>
      <p className="text-xs text-text-secondary">
        {t('password.strengthLabel', { level: t(`password.strength.${level}`) })}
      </p>
    </div>
  );
}
