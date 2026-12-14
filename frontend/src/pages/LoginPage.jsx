import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, Sparkles, XCircle } from 'lucide-react';
import BrandMark from '../components/BrandMark';
import PasswordInput from '../components/PasswordInput';
import { loginUser } from '../store/authSlice';

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const busy = useSelector((state) => state.auth.status === 'loading');
  const [portal, setPortal] = useState('employee');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await dispatch(loginUser({ email, password, portal, role: portal })).unwrap();
      navigate('/', { replace: true });
    } catch (loginError) {
      setError(typeof loginError === 'string' ? loginError : loginError?.message || 'Something went wrong. Please try again.');
    }
  };

  return (
    <main className="login-page">
      <div className="login-orb orb-a" />
      <div className="login-orb orb-b" />
      <div className="login-brand"><BrandMark /><span>LUMINA</span></div>
      <section className="login-card">
        <div className="login-heading">
          <div className="eyebrow"><Sparkles size={14} /> PEOPLE, IN SYNC</div>
          <h1>Welcome back</h1>
          <p>Sign in to your Lumina workspace.</p>
        </div>
        <div className="portal-switch" role="tablist">
          {['employee', 'hr', 'admin'].map((role) => (
            <button key={role} className={portal === role ? 'selected' : ''} onClick={() => setPortal(role)} type="button">
              {role === 'hr' ? 'HR' : role[0].toUpperCase() + role.slice(1)}
            </button>
          ))}
        </div>
        <form onSubmit={submit} className="login-form">
          <label>
            Email address
            <input type="email" placeholder="you@company.com" value={email} onChange={(event) => setEmail(event.target.value)} required autoComplete="username" />
          </label>
          <label>
            Password
            <PasswordInput placeholder="Enter your password" value={password} onChange={(event) => setPassword(event.target.value)} required autoComplete="current-password" />
          </label>
          {error && <div className="form-error"><XCircle size={16} />{error}</div>}
          <button className="primary-button full-button" disabled={busy}>
            {busy ? <><span className="spinner" /> Signing in…</> : <>Sign in <span>→</span></>}
          </button>
        </form>
        <div className="login-foot"><ShieldCheck size={15} /> Secure access to your company workspace</div>
      </section>
      <div className="login-caption">Thoughtful tools for better workdays <span>·</span> © 2025 Lumina</div>
    </main>
  );
}
