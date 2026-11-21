import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container page-hero">
      <h1>404</h1>
      <p>This page could not be found.</p>
      <p style={{ marginTop: 20 }}><Link to="/" className="btn btn-primary">Back to Home</Link></p>
    </div>
  );
}
