import { useState } from 'react'
import { toast } from 'sonner'
import { LogIn } from 'lucide-react'
import { useTranslate } from '@/i18n/use-translate'
import { Button } from '../../ui/button'
import { LoadingSpinner } from '../../ui/LoadingSpinner'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from '../../ui/dialog'

export function AccountSignInButton({
  identity,
  label,
  disabled,
  pending,
  onSignIn,
  onCancel,
  shared
}: {
  identity: string
  label: string
  disabled: boolean
  pending?: boolean
  onSignIn: () => void
  onCancel?: () => Promise<boolean>
  shared?: 'Codex' | 'Claude' | 'Antigravity'
}) {
  const t = useTranslate()
  const [open, setOpen] = useState(false)
  const cancel = t('accounts.hostSignIn.cancel', 'Cancel')
  const action = pending && onCancel ? cancel : label
  return (
    <>
      <Button
        type="button"
        size="toolbar"
        variant="outline"
        aria-label={`${action} · ${identity}`}
        aria-busy={pending || undefined}
        disabled={pending ? !onCancel : disabled}
        onClick={(event) => {
          event.stopPropagation()
          if (event.detail > 1) {
            return
          }
          if (pending) {
            void onCancel?.().catch(() =>
              toast.error(
                t('accounts.directory.cancelFailed', 'Could not cancel sign-in. Try again.')
              )
            )
          } else if (shared) {
            setOpen(true)
          } else {
            onSignIn()
          }
        }}
      >
        {pending ? (
          <LoadingSpinner className="size-3.5" />
        ) : (
          <LogIn className="@max-[250px]:hidden" />
        )}
        {action}
      </Button>
      {shared && open && (
        <Dialog open onOpenChange={setOpen}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="break-words">
                {label} · {identity}
              </DialogTitle>
              <DialogDescription>
                {shared === 'Antigravity'
                  ? t(
                      'accounts.directory.sharedGoogle',
                      'Choose this account in Google. The account you choose becomes the shared agy login for chats and terminals on this host. Choosing another account may save it as a new account.'
                    )
                  : t(
                      'accounts.directory.sharedLogin',
                      'This updates the default {{provider}} login on this device, including other apps and terminals that use it. Your managed account selection stays the same.',
                      { provider: shared }
                    )}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button variant="outline" onClick={() => setOpen(false)}>
                {cancel}
              </Button>
              <Button
                disabled={disabled}
                onClick={() => {
                  setOpen(false)
                  onSignIn()
                }}
              >
                {label}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
