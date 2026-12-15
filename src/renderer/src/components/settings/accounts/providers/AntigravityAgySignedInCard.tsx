import { Eye } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '../../../ui/button'
import { AccountCard } from '../account-card'

/** agy holds a login in the keychain these rows haven't read yet. */
export function AntigravityAgySignedInCard({
  error,
  busy,
  signIn,
  onShow
}: {
  error: React.ReactNode
  busy?: boolean
  signIn?: React.ReactNode
  onShow: () => void
}): React.JSX.Element {
  const t = useTranslate()
  return (
    <AccountCard
      title={t('accounts.antigravity.signedInUnread', 'agy is signed in')}
      detail={
        error ?? (
          <span className="min-w-0">
            {t(
              'accounts.antigravity.unreadDetail',
              'Show the account to see which one. macOS may ask you to allow keychain access.'
            )}
          </span>
        )
      }
      signIn={signIn}
      actions={
        <Button size="xs" variant="ghost-muted" disabled={busy} onClick={onShow}>
          <Eye />
          {t('accounts.antigravity.showAccount', 'Show account')}
        </Button>
      }
    />
  )
}
