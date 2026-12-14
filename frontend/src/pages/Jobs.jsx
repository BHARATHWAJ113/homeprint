import { useState } from 'react';
import { jobs as initialJobs } from '../mockData';

const cancellable = ['Queued', 'Printing'];

export default function Jobs() {
  const [jobs, setJobs] = useState(initialJobs);
  const cancel = (id) =>
    setJobs(jobs.map((j) => (j.id === id ? { ...j, status: 'Cancelled' } : j)));

  return (
    <section>
      <h1>Jobs & history</h1>
      <div className="card table-wrap">
        <table>
          <thead>
            <tr><th>Job</th><th>File</th><th>Pages</th><th>Copies</th><th>Mode</th><th>Status</th><th>Submitted</th><th /></tr>
          </thead>
          <tbody>
            {jobs.map((j) => (
              <tr key={j.id}>
                <td>{j.id}</td>
                <td>{j.file}</td>
                <td>{j.pages}</td>
                <td>{j.copies}</td>
                <td>{j.colour ? 'Colour' : 'Grayscale'}</td>
                <td><span className={`badge ${j.status.toLowerCase()}`}>{j.status}</span></td>
                <td>{j.created}</td>
                <td>
                  {cancellable.includes(j.status) && (
                    <button className="btn danger small" onClick={() => cancel(j.id)}>Cancel</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
