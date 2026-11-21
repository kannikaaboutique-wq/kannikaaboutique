import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { notifySuccess, notifyError } from '../utils/toast';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email || !form.password) return notifyError('Please fill in all fields');
    if (form.password.length < 6) return notifyError('Password must be at least 6 characters');
    if (form.password !== form.confirm) return notifyError('Passwords do not match');
    setBusy(true);
    try {
      // Note: no role is sent. The server always creates a normal "user".
      await register({ name: form.name, email: form.email, password: form.password });
      notifySuccess('Account created successfully!');
      navigate('/', { replace: true });
    } catch (err) {
      notifyError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <form className="form-card" onSubmit={onSubmit} noValidate>
        <h1>Create Account</h1>
        <p className="sub">Join Kannikaa Boutique</p>
        <div className="field"><label htmlFor="name">Full Name</label>
          <input id="name" name="name" autoComplete="name" value={form.name} onChange={onChange} /></div>
        <div className="field"><label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="email" value={form.email} onChange={onChange} /></div>
        <div className="field"><label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="new-password" value={form.password} onChange={onChange} /></div>
        <div className="field"><label htmlFor="confirm">Confirm Password</label>
          <input id="confirm" name="confirm" type="password" autoComplete="new-password" value={form.confirm} onChange={onChange} /></div>
        <button className="btn btn-primary" disabled={busy}>{busy ? 'Creating…' : 'Register'}</button>
        <p className="form-foot">Already registered? <Link to="/login">Login</Link></p>
      </form>
    </div>
  );
}
