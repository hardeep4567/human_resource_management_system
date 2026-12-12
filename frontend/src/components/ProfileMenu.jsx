import { LogOut, Users } from 'lucide-react';
import { initials } from '../utils/format';

export default function ProfileMenu({ userName, email, onViewProfile, onSignOut }) {
  return <div role="menu" aria-label="Profile menu">
    <div className="flex items-center gap-3 border-b border-white/10 pb-3">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/25 bg-gradient-to-br from-pink-200 to-violet-600 text-sm font-bold text-white">{initials(userName)}</span>
      <span className="min-w-0 flex-1 overflow-hidden"><strong className="block truncate text-sm font-semibold text-slate-100">{userName}</strong><small className="mt-1 block truncate text-xs text-slate-400">{email || 'Workspace member'}</small></span>
    </div>
    <button type="button" role="menuitem" className="mt-2 flex w-full appearance-none items-center gap-2 rounded-lg border-0 bg-transparent px-3 py-2 text-left text-sm text-slate-200 transition-colors hover:bg-white/5" onClick={onViewProfile}><Users size={16}/>My profile</button>
    <button type="button" role="menuitem" className="flex w-full appearance-none items-center gap-2 rounded-lg border-0 bg-transparent px-3 py-2 text-left text-sm text-rose-300 transition-colors hover:bg-rose-400/10" onClick={onSignOut}><LogOut size={16}/>Sign out</button>
  </div>;
}
