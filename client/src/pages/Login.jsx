import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { notifySuccess, notifyError } from '../utils/toast';

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) return notifyError('Please enter email and password');
    setBusy(true);
    try {
      const user = await login(form);
      notifySuccess(`Welcome back, ${user.name.split(' ')[0]}!`);
      navigate(location.state?.from || '/', { replace: true });
    } catch (err) {
      notifyError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <form className="form-card" onSubmit={onSubmit} noValidate>
        <h1>Welcome Back</h1>
        <p className="sub">Login to your account</p>
        <div className="field"><label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={onChange} /></div>
        <div className="field"><label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="current-password" value={form.password} onChange={onChange} /></div>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Signing in…' : 'Login'}</button>
        <p className="form-foot">New here? <Link to="/register">Create an account</Link></p>
      </form>
    </div>
  );
}
