import { Download, KeyRound, Link2, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { CHANGE_PASSWORD_PATH, logOut, useMe } from '../../auth';
import { Avatar, DropdownMenu, toast, type DropdownMenuItem } from '../../ui';
import { apiPost } from '../../config/api';
import { useStore } from '../../utils/store';
import { canInstallOnIos, installPortal, pwaStore } from '../../pwa/runtime';
import { initialsOf, ROLE_LABELS } from '../../shared/labels';

/** Shared account actions, used by desktop and the mobile account screen. */
export function useAccountActions(): DropdownMenuItem[] {
  const { user } = useMe();
  const navigate = useNavigate();
  const { install, installed } = useStore(pwaStore);
  const showInstall = !installed && (install || canInstallOnIos());
  const passwordLink = useMutation({
    mutationFn: () => apiPost('/auth/forgot-password', { email: user.email }, { skipAuthRefresh: true }),
    onSuccess: () => toast.success(`Password setup instructions sent to ${user.email}`),
  });

  return [
        ...(showInstall ? [{ label: 'Install Qist app', icon: Download, onClick: () => void installPortal() }] : []),
        ...(!user.googleLinked ? [{ label: 'Connect Google', icon: Link2, onClick: () => navigate('/connect-google') }] : []),
        ...(user.passwordEnabled === false
          ? [{ label: 'Set password by email', icon: KeyRound, disabled: passwordLink.isPending, onClick: () => passwordLink.mutate() }]
          : [{ label: 'Change password', icon: KeyRound, onClick: () => navigate(CHANGE_PASSWORD_PATH) }]),
        { label: 'Sign out', icon: LogOut, danger: true, onClick: () => void logOut() },
  ];
}

/** Desktop account dropdown; the mobile account page uses the same actions. */
export default function UserMenu({ compact = false }: { compact?: boolean }) {
  const { user } = useMe();
  const items = useAccountActions();
  return (
    <DropdownMenu
      align="left"
      items={items}
      trigger={
        <button
          type="button"
          aria-haspopup="menu"
          aria-label={`Account menu for ${user.fullName}`}
          className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded-control p-1 text-left transition-colors duration-150 hover:bg-border/60"
        >
          <Avatar initials={initialsOf(user.fullName)} alt="" size="sm" />
          {!compact && (
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium text-ink">{user.fullName}</span>
              <span className="block truncate text-xs text-muted">{ROLE_LABELS[user.role]}</span>
            </span>
          )}
        </button>
      }
    />
  );
}
