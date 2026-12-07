import { Link } from "react-router-dom";
import { Compass } from "lucide-react";

export default function NotFound() {
  return (
    <div className="auth-page">
      <div className="card auth-card" style={{ textAlign: "center" }}>
        <div className="empty" style={{ border: 0 }}>
          <Compass />
          <strong>Page not found</strong>
          <span>The page you are looking for does not exist or was moved.</span>
        </div>
        <Link className="btn btn-primary btn-block" to="/">Back to CENNA PROFILE</Link>
      </div>
    </div>
  );
}
