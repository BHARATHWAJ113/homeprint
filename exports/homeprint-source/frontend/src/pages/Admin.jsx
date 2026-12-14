import { users, printer, jobs } from '../mockData';

export default function Admin() {
  return (
    <section>
      <h1>Admin dashboard</h1>
      <div className="stats">
        <div className="card stat">
          <span className="muted">Printer queue</span>
          <strong><span className={`dot ${printer.online ? 'on' : 'off'}`} />{printer.queue}</strong>
          <span className="muted">{printer.online ? 'Online' : 'Offline'}</span>
        </div>
        <div className="card stat"><span className="muted">Total jobs</span><strong>{jobs.length}</strong></div>
        <div className="card stat"><span className="muted">Active users</span><strong>{users.filter((u) => u.active).length}</strong></div>
      </div>
      <div className="card table-wrap">
        <h2>Users</h2>
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Jobs</th><th>Status</th></tr></thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.name}</td>
                <td>{u.email}</td>
                <td>{u.role}</td>
                <td>{u.jobs}</td>
                <td><span className={`badge ${u.active ? 'completed' : 'cancelled'}`}>{u.active ? 'Active' : 'Disabled'}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
