import { useState } from 'react';
import { NavLink, Outlet, Link } from 'react-router-dom';
import { currentUser, printer } from '../mockData';

const links = [
  { to: '/dashboard', label: 'New print' },
  { to: '/jobs', label: 'Jobs & history' },
  { to: '/admin', label: 'Admin' },
];

export default function Layout() {
  const [open, setOpen] = useState(false);
  return (
    <div className="app">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <div className="brand">HomePrint</div>
        <nav>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} onClick={() => setOpen(false)}>{l.label}</NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <span className={`dot ${printer.online ? 'on' : 'off'}`} />
          {printer.online ? 'Printer online' : 'Printer offline'}
          <Link to="/" className="logout">Log out</Link>
        </div>
      </aside>
      <div className="main">
        <header className="topbar">
          <button className="menu-btn" onClick={() => setOpen(!open)} aria-label="Toggle menu">☰</button>
          <span className="user">{currentUser.name}</span>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
