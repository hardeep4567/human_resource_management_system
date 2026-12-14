import { useDispatch } from 'react-redux';
import { ShieldCheck, Sparkles } from 'lucide-react';
import * as api from '../services/api';
import { PageHeading } from '../components/WorkspaceUI';
import ProfilePhotoUpload from '../components/ProfilePhotoUpload';
import { updateCurrentUser } from '../store/authSlice';
import { initials } from '../utils/format';

export default function ProfilePage({ user, ctx, workspaceName = ctx.workspaceName || 'Northstar Studio' }) {
  const dispatch = useDispatch();

  const uploadPhoto = async (file) => {
    const result = await api.uploadOwnProfilePhoto(file);
    if (!result?.data?.photoUrl) throw new Error('The server did not return the uploaded profile photo.');
    dispatch(updateCurrentUser(result.data));
    ctx.notify('Profile photo updated.');
  };

  return <>
    <PageHeading eyebrow="YOUR SPACE" title="My profile" subtitle="Your details, just the way your team sees them."/>
    <div className="profile-page-grid">
      <section className="panel profile-card">
        <div className="profile-cover"/>
        <div className="profile-large-avatar">
          {user?.photoUrl ? <img src={user.photoUrl} alt={`${user.name || 'Your'} profile`} /> : initials(user?.name)}
        </div>
        <ProfilePhotoUpload onUpload={uploadPhoto}/>
        <h2>{user?.name || 'Team member'}</h2>
        <p>{user?.role || 'Workspace member'}</p>
        <span className="badge approved"><i/> Active member</span>
        <div className="profile-divider"/>
        <div className="profile-detail"><span>Email address</span><b>{user?.email || 'Not provided'}</b></div>
        <div className="profile-detail"><span>Access level</span><b>{user?.role || 'Employee'}</b></div>
        <div className="profile-detail"><span>Workspace</span><b>{workspaceName}</b></div>
      </section>
      <section className="panel profile-welcome">
        <div className="welcome-kicker"><Sparkles size={14}/> A LITTLE ABOUT YOUR SPACE</div>
        <h2>Good work happens<br/>when people feel <em>seen.</em></h2>
        <p>Your profile at {workspaceName} helps your team stay connected and makes the everyday a little easier.</p>
        <div className="profile-tip">
          <div className="quick-icon violet-bg"><ShieldCheck size={17}/></div>
          <div><b>Your data stays yours</b><small>Your profile information is visible only to authorized workspace members.</small></div>
        </div>
      </section>
    </div>
  </>;
}
