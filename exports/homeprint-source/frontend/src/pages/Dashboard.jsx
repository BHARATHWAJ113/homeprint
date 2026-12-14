import { useState } from 'react';
import { printer, jobs } from '../mockData';

export default function Dashboard() {
  const [file, setFile] = useState(null);
  const [copies, setCopies] = useState(1);
  const [colour, setColour] = useState(false);
  const [message, setMessage] = useState('');
  const pages = file ? 6 : 0; // mock page count

  const submit = (e) => {
    e.preventDefault();
    setMessage(`Mock: ${copies} × ${file.name} queued to ${printer.queue}.`);
  };

  return (
    <section>
      <h1>New print job</h1>
      <div className="stats">
        <div className="card stat"><span className="muted">Printer</span><strong>{printer.model}</strong></div>
        <div className="card stat"><span className="muted">Status</span><strong>{printer.status}</strong></div>
        <div className="card stat"><span className="muted">Jobs this week</span><strong>{jobs.length}</strong></div>
      </div>
      <form className="card form-grid" onSubmit={submit}>
        <label className="full">PDF document
          <input type="file" accept="application/pdf,.pdf" onChange={(e) => setFile(e.target.files[0] || null)} />
        </label>
        {file && (
          <div className="full preview">
            <strong>{file.name}</strong>
            <span className="muted">{(file.size / 1024).toFixed(1)} KB · {pages} pages (mock)</span>
          </div>
        )}
        <label>Copies
          <input type="number" min={1} max={20} value={copies} onChange={(e) => setCopies(Number(e.target.value))} />
        </label>
        <label>Colour
          <select value={colour ? 'colour' : 'bw'} onChange={(e) => setColour(e.target.value === 'colour')}>
            <option value="bw">Grayscale</option>
            <option value="colour">Colour</option>
          </select>
        </label>
        <label>Sides
          <select defaultValue="single"><option value="single">Single-sided</option></select>
        </label>
        <div className="full actions">
          <button className="btn primary" type="submit" disabled={!file}>Submit print job</button>
        </div>
        {message && <p className="full success">{message}</p>}
      </form>
    </section>
  );
}
