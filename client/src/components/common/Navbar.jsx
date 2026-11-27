import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  Menu,
  X,
  MapPin,
  LogIn,
  UserPlus,
} from "lucide-react";

import {
  useState,
} from "react";

import { useAuth } from "../../context/AuthContext";


export default function Navbar() {

  const [open, setOpen] = useState(false);

  const navigate = useNavigate();

  const {
    user,
    isAuthenticated,
    logout,
  } = useAuth();


  const handleLogout = () => {

    logout();

    navigate("/");

  };


  return (

    <nav className="navbar">

      <div className="navbar-container">

        {/* LOGO */}

        <Link
          to="/"
          className="brand"
        >

          <div className="brand-icon">
            <MapPin size={22} />
          </div>

          <div>
            <strong>CiviFix</strong>

            <span>AI</span>

            <small>
              Citizen Services
            </small>
          </div>

        </Link>


        {/* DESKTOP */}

        <div className="nav-links">

          <Link to="/">
            Home
          </Link>

          <Link to="/report">
            Report Issue
          </Link>

          <Link to="/track">
            Track Complaint
          </Link>

          <Link to="/about">
            About
          </Link>

          <Link to="/contact">
            Contact
          </Link>

        </div>


        {/* AUTH */}

        <div className="nav-actions">

          {isAuthenticated ? (

            <>
              <Link
                to="/dashboard"
                className="dashboard-link"
              >
                Dashboard
              </Link>

              <button
                onClick={handleLogout}
                className="logout-btn"
              >
                Logout
              </button>
            </>

          ) : (

            <>
              <Link
                to="/login"
                className="login-btn"
              >
                <LogIn size={17} />
                Login
              </Link>

              <Link
                to="/register"
                className="register-btn"
              >
                <UserPlus size={17} />
                Register
              </Link>
            </>

          )}

        </div>


        {/* MOBILE */}

        <button
          className="mobile-menu"
          onClick={() => setOpen(!open)}
        >

          {open
            ? <X />
            : <Menu />
          }

        </button>

      </div>


      {open && (

        <div className="mobile-nav">

          <Link to="/">
            Home
          </Link>

          <Link to="/report">
            Report Issue
          </Link>

          <Link to="/track">
            Track Complaint
          </Link>

          <Link to="/about">
            About
          </Link>

          <Link to="/contact">
            Contact
          </Link>

        </div>

      )}

    </nav>

  );

}