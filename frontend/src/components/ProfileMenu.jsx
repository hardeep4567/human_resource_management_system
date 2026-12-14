import { LogOut, Users } from 'lucide-react';
import { initials } from '../utils/format';

export default function ProfileMenu({ userName, email, photoUrl, onViewProfile, onSignOut }) {
  return <div className="profile-menu" role="menu" aria-label="Profile menu">
    <div className="profile-menu-heading">
      <span className="profile-menu-avatar">{photoUrl ? <img src={photoUrl} alt=""/> : initials(userName)}</span>
      <span className="profile-menu-details"><strong>{userName}</strong><small>{email || 'Workspace member'}</small></span>
    </div>
    <button type="button" role="menuitem" className="profile-menu-item" onClick={onViewProfile}><Users size={16}/><span>My profile</span></button>
    <button type="button" role="menuitem" className="profile-menu-item profile-menu-signout" onClick={onSignOut}><LogOut size={16}/><span>Sign out</span></button>
  </div>;
}
