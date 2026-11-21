import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { changePassword, updateProfile } from '../../api/userApi';
import { notifyError, notifySuccess } from '../../utils/toast';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, email: user.email, phone: user.phone || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [pwBusy, setPwBusy] = useState(false);

  const saveProfile = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return notifyError('Name is required');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return notifyError('Enter a valid email');
    const phone = form.phone.replace(/\D/g, '');
    if (phone && !/^(91)?[6-9][0-9]{9}$/.test(phone)) return notifyError('Enter a valid 10-digit mobile number');
    setBusy(true);
    try {
      const d = await updateProfile(form);
      updateUser(d.user);
      notifySuccess('Profile updated');
    } catch (err) { notifyError(err.message); } finally { setBusy(false); }
  };

  const savePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword.length < 6) return notifyError('New password must be at least 6 characters');
    if (pw.newPassword !== pw.confirm) return notifyError('New passwords do not match');
    setPwBusy(true);
    try {
      await changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      notifySuccess('Password changed');
    } catch (err) { notifyError(err.message); } finally { setPwBusy(false); }
  };

  return (
    <>
      <form className="card acc-card" onSubmit={saveProfile} noValidate>
        <h3>My Profile</h3>
        <div className="field"><label htmlFor="pf-name">Full name</label><input id="pf-name" value={form.name} maxLength={80} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div className="field"><label htmlFor="pf-email">Email</label><input id="pf-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <div className="field"><label htmlFor="pf-phone">Mobile number</label><input id="pf-phone" type="tel" value={form.phone} maxLength={14} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="10-digit number" /></div>
        <button className="btn btn-primary btn-sm" disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
      </form>

      <form className="card acc-card" onSubmit={savePassword} noValidate>
        <h3>Change password</h3>
        <div className="field"><label htmlFor="pw-cur">Current password</label><input id="pw-cur" type="password" autoComplete="current-password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} /></div>
        <div className="field"><label htmlFor="pw-new">New password</label><input id="pw-new" type="password" autoComplete="new-password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></div>
        <div className="field"><label htmlFor="pw-conf">Confirm new password</label><input id="pw-conf" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} /></div>
        <button className="btn btn-primary btn-sm" disabled={pwBusy}>{pwBusy ? 'Updating…' : 'Change password'}</button>
      </form>
    </>
  );
}
