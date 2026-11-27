import {
  MapPin,
  Mail,
  Phone,
} from "lucide-react";


export default function Footer() {

  return (

    <footer className="footer">

      <div className="footer-container">

        <div className="footer-brand">

          <h2>
            CiviFix <span>AI</span>
          </h2>

          <p>
            An intelligent civic grievance platform
            designed to make reporting, tracking and
            resolving civic issues easier.
          </p>

          <p className="location">
            <MapPin size={16} />
            Pune / Pimpri-Chinchwad, Maharashtra
          </p>

        </div>


        <div>

          <h3>
            Citizen Services
          </h3>

          <a href="/report">
            Report an Issue
          </a>

          <a href="/track">
            Track Complaint
          </a>

          <a href="/dashboard">
            My Complaints
          </a>

        </div>


        <div>

          <h3>
            Quick Links
          </h3>

          <a href="/">
            Home
          </a>

          <a href="/about">
            About
          </a>

          <a href="/contact">
            Contact
          </a>

        </div>


        <div>

          <h3>
            Contact
          </h3>

          <p>
            <Mail size={15} />
            support@civifix.ai
          </p>

          <p>
            <Phone size={15} />
            Citizen Support
          </p>

        </div>

      </div>


      <div className="footer-bottom">

        <p>
          © 2026 CiviFix AI. Academic Project.
        </p>

        <p>
          Smart Civic Services for Better Communities
        </p>

      </div>

    </footer>

  );

}