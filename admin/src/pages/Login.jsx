import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { notifySuccess, notifyError } from '../utils/toast';
import logo from '../assets/logo.png';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const { admin, login } = useAuth();
  const navigate = useNavigate();

  if (admin) return <Navigate to="/" replace />;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return notifyError('Please enter email and password');
    setBusy(true);
    try {
      await login(form);
      notifySuccess('Welcome, admin!');
      navigate('/', { replace: true });
    } catch (err) {
      notifyError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-wrap">
      <form className="form-card" onSubmit={onSubmit} noValidate>
        <img src={logo} alt="Kannikaa Boutique" className="login-logo" />
        <h1>Admin Login</h1>
        <p className="sub">Sign in to manage your website</p>
        <div className="field"><label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={onChange} /></div>
        <div className="field"><label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" value={form.password} onChange={onChange} /></div>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>
      </form>
    </div>
  );
}
