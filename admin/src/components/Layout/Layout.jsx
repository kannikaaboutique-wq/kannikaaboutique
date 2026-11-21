import { useState } from 'react';
import Sidebar from '../Sidebar/Sidebar';
import Header from '../Header/Header';
import './Layout.css';

export default function Layout({ title, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="layout">
      <Sidebar open={open} onClose={() => setOpen(false)} />
      <div className="layout-main">
        <Header title={title} onMenu={() => setOpen(true)} />
        <div className="layout-content">{children}</div>
      </div>
    </div>
  );
}
