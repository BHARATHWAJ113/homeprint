import { Link, useNavigate } from 'react-router-dom';

export function Login() {
  const navigate = useNavigate();
  const submit = (e) => { e.preventDefault(); navigate('/dashboard'); };
  return (
    <div className="auth">
      <form className="card auth-card" onSubmit={submit}>
        <h1>Sign in to HomePrint</h1>
        <label>Email<input type="email" required placeholder="you@example.com" /></label>
        <label>Password<input type="password" required /></label>
        <button className="btn primary" type="submit">Sign in</button>
        <p className="muted">No account? <Link to="/register">Register</Link></p>
      </form>
    </div>
  );
}

export function Register() {
  const navigate = useNavigate();
  const submit = (e) => { e.preventDefault(); navigate('/dashboard'); };
  return (
    <div className="auth">
      <form className="card auth-card" onSubmit={submit}>
        <h1>Create account</h1>
        <label>Name<input required /></label>
        <label>Email<input type="email" required /></label>
        <label>Password<input type="password" minLength={8} required /></label>
        <button className="btn primary" type="submit">Register</button>
        <p className="muted">Have an account? <Link to="/">Sign in</Link></p>
      </form>
    </div>
  );
}
