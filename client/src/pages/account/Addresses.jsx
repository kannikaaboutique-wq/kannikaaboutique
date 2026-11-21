import { useEffect, useState } from 'react';
import Loader from '../../components/Loader/Loader';
import AddressForm from '../../components/AddressForm/AddressForm';
import { createAddress, deleteAddress, getAddresses, setDefaultAddress, updateAddress } from '../../api/addressApi';
import { addressLine } from '../../utils/orderStatus';
import { notifyError, notifySuccess } from '../../utils/toast';

export default function Addresses() {
  const [list, setList] = useState(null);
  const [editing, setEditing] = useState(null); // null | 'new' | address
  const [busy, setBusy] = useState(false);

  const load = () => getAddresses().then(setList).catch((e) => { notifyError(e.message); setList([]); });
  useEffect(() => { load(); }, []);

  const save = async (data) => {
    setBusy(true);
    try {
      if (editing === 'new') await createAddress(data); else await updateAddress(editing._id, data);
      notifySuccess('Address saved');
      setEditing(null);
      await load();
    } catch (e) { notifyError(e.message); } finally { setBusy(false); }
  };

  const act = async (fn, msg) => { try { await fn(); if (msg) notifySuccess(msg); await load(); } catch (e) { notifyError(e.message); } };

  if (!list) return <Loader />;

  return (
    <div className="card acc-card">
      <div className="acc-head"><h3>My Addresses</h3>{!editing && <button className="btn btn-primary btn-sm" onClick={() => setEditing('new')}>＋ Add address</button>}</div>
      {editing && <AddressForm initial={editing === 'new' ? undefined : editing} onSubmit={save} onCancel={() => setEditing(null)} busy={busy} />}
      {!editing && !list.length && <p className="muted">No saved addresses yet.</p>}
      {!editing && (
        <div className="addr-grid">
          {list.map((a) => (
            <div key={a._id} className={`addr-card ${a.isDefault ? 'default' : ''}`}>
              {a.isDefault && <span className="badge badge-ok">Default</span>}
              <p><b>{a.fullName}</b>{a.label && <em> · {a.label}</em>}</p>
              <p className="muted">{a.mobile} · {a.email}</p>
              <p>{addressLine(a)}</p>
              {a.landmark && <p className="muted">Landmark: {a.landmark}</p>}
              <div className="form-actions">
                <button className="btn btn-outline btn-sm" onClick={() => setEditing(a)}>Edit</button>
                {!a.isDefault && <button className="btn btn-outline btn-sm" onClick={() => act(() => setDefaultAddress(a._id), 'Default address updated')}>Set default</button>}
                <button className="btn btn-outline btn-sm danger" onClick={() => window.confirm('Delete this address?') && act(() => deleteAddress(a._id), 'Address deleted')}>Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
