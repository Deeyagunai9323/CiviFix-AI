import {
  MapPin,
  Menu,
  X,
  ArrowRight,
  Camera,
  BrainCircuit,
  Building2,
  CheckCircle2,
  Mic,
  ShieldCheck,
  Clock3,
  MapPinned,
  ChevronRight,
  Smartphone,
  CircleAlert,
  Trash2,
  Droplets,
  Lightbulb,
  Construction,
  TreePine,
  Route,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { dashboardPath } from "./services/authService";
import Footer from "./components/common/Footer";
function App() {
    const navigate = useNavigate();
  const { user } = useAuth();
  const [mobileMenu, setMobileMenu] = useState(false);
  const landingRef=useRef(null);
  useEffect(()=>{
    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){entry.target.classList.add('cf-revealed');observer.unobserve(entry.target);}
    }),{threshold:.12});
    landingRef.current?.querySelectorAll('main > section:not(.hero-section) .section-heading, .process-card, .issue-card, .voice-content, .voice-visual, .about-card, .cta-container').forEach(el=>observer.observe(el));
    return ()=>observer.disconnect();
  },[]);


  const scrollToSection = (id) => {

    document
      .getElementById(id)
      ?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      });

    setMobileMenu(false);
  };


  return (

    <div className="civifix-app" ref={landingRef}>

      {/* =====================================================
          NAVBAR
      ===================================================== */}

      <header className="navbar">

        <div className="navbar-inner">

          {/* LOGO */}

          <button
            className="brand"
            onClick={() => scrollToSection("home")}
          >

            <div className="brand-logo">
              <MapPin size={23} />
            </div>

            <div className="brand-text">

              <div>
                CiviFix
                <span> AI</span>
              </div>

              <small>
                Smart Civic Services
              </small>

            </div>

          </button>


          {/* DESKTOP NAVIGATION */}

          <nav className="desktop-nav">

            <button onClick={() => scrollToSection("home")}>
              Home
            </button>

            <button onClick={() => scrollToSection("how-it-works")}>
              How It Works
            </button>

            <button onClick={() => scrollToSection("issues")}>
              Civic Issues
            </button>

            <button onClick={() => scrollToSection("about")}>
              About
            </button>

          </nav>


          {/* DESKTOP ACTIONS */}

          <div className="navbar-actions">

           <button
  className="login-button"
  onClick={() => navigate(user ? dashboardPath(user.role) : "/login")}
>
  {user ? "Dashboard" : "Sign in"}
</button>

            <button
              className="register-button"
              onClick={() => navigate(user ? dashboardPath(user.role) : "/register")}
            >
              {user ? "Open workspace" : "Create account"}
              <ArrowRight size={16} />
            </button>

          </div>


          {/* MOBILE MENU BUTTON */}

          <button
            className="mobile-menu-button"
            aria-label={mobileMenu ? "Close navigation" : "Open navigation"}
            aria-expanded={mobileMenu}
            onClick={() => setMobileMenu(!mobileMenu)}
          >

            {mobileMenu
              ? <X size={25} />
              : <Menu size={25} />
            }

          </button>

        </div>


        {/* MOBILE NAV */}

        {mobileMenu && (

          <div className="mobile-navigation">

            <button onClick={() => scrollToSection("home")}>
              Home
            </button>

            <button onClick={() => scrollToSection("how-it-works")}>
              How It Works
            </button>

            <button onClick={() => scrollToSection("issues")}>
              Civic Issues
            </button>

            <button onClick={() => scrollToSection("about")}>
              About
            </button>

            <button className="cf-mobile-signin" onClick={() => navigate(user ? dashboardPath(user.role) : "/login")}>{user ? "Dashboard" : "Sign in"}</button>

            <button
              className="mobile-get-started"
              onClick={() => navigate(user ? dashboardPath(user.role) : "/register")}
            >
              {user ? "Open workspace" : "Create account"}
            </button>

          </div>

        )}

      </header>


      {/* =====================================================
          HERO
      ===================================================== */}

      <main>

        <section
          id="home"
          className="hero-section"
        >

          <div className="hero-background-shape shape-one" />
          <div className="hero-background-shape shape-two" />


          <div className="hero-container">

            {/* LEFT */}

            <div className="hero-content">

              <div className="location-badge">

                <MapPin size={15} />

                <span>
                  Pune • Pimpri-Chinchwad
                </span>

              </div>


              <h1>

                Report Civic Issues.

                <span>
                  Get Them Resolved.
                </span>

              </h1>


              <p className="hero-description">

                CiviFix AI makes it easier for citizens
                to report potholes, garbage, water leaks,
                broken streetlights and other civic issues —
                using text, images or even your voice.

              </p>


              <div className="hero-buttons">

                <button
                  className="primary-button"
                  onClick={() => navigate("/citizen/report")}
                >

                  Report an Issue

                  <ArrowRight size={18} />

                </button>
                {!user && <button className="secondary-button cf-hero-signup" onClick={()=>navigate('/register')}>Create an account <ArrowRight size={17}/></button>}

              </div>


              <div className="hero-trust">

                <div className="trust-item">

                  <ShieldCheck size={18} />

                  <span>
                    Citizen Friendly
                  </span>

                </div>


                <div className="trust-item">

                  <MapPinned size={18} />

                  <span>
                    Location Based
                  </span>

                </div>


                <div className="trust-item">

                  <BrainCircuit size={18} />

                  <span>
                    AI Powered
                  </span>

                </div>

              </div>

            </div>


            {/* RIGHT - DASHBOARD VISUAL */}

            <div className="hero-visual">

              <div className="dashboard-card">

                <div className="dashboard-top">

                  <div>

                    <span className="mini-label">
                      CIVIC SERVICES OVERVIEW
                    </span>

                    <h3>
                      Your City
                    </h3>

                  </div>

                  <div className="live-indicator">
                    <span />
                    Illustrative map
                  </div>

                </div>


                {/* MAP VISUAL */}

                <div className="map-preview">

                  <div className="map-road road-one" />
                  <div className="map-road road-two" />
                  <div className="map-road road-three" />

                  <div className="map-pin pin-one">
                    <CircleAlert size={18} />
                  </div>

                  <div className="map-pin pin-two">
                    <Construction size={17} />
                  </div>

                  <div className="map-pin pin-three">
                    <Droplets size={17} />
                  </div>

                  <div className="map-pin pin-four">
                    <Lightbulb size={17} />
                  </div>


                  <div className="map-location-card">

                    <MapPin size={15} />

                    <div>

                      <strong>
                        Pimpri-Chinchwad
                      </strong>

                      <small>
                        Maharashtra
                      </small>

                    </div>

                  </div>

                </div>


                {/* DASHBOARD STATS */}

                <div className="dashboard-stats">

                  <div>

                    <strong>
                      Photo
                    </strong>

                    <span>
                      Reporting
                    </span>

                  </div>


                  <div>

                    <strong>
                      Voice
                    </strong>

                    <span>
                      Grievances
                    </span>

                  </div>


                  <div>

                    <strong>
                      GPS
                    </strong>

                    <span>
                      Location
                    </span>

                  </div>

                </div>

              </div>


              {/* FLOATING CARD */}

              <div className="floating-resolution-card">

                <div className="success-icon">
                  <CheckCircle2 size={19} />
                </div>

                <div>

                  <strong>
                    Resolution updates
                  </strong>

                  <span>
                    Citizen notification
                  </span>

                </div>

              </div>


              <div className="floating-ai-card">

                <BrainCircuit size={20} />

                <div>

                  <strong>
                    AI-assisted reporting
                  </strong>

                  <span>
                    Severity and priority
                  </span>

                </div>

              </div>

            </div>

          </div>

        </section>


        {/* =====================================================
            STATS
        ===================================================== */}

        <section className="stats-section">

          <div className="stats-container">

            <div className="stat">

              <strong>
                3
              </strong>

              <span>
                Planned voice languages
              </span>

            </div>


            <div className="stat">

              <strong>
                2
              </strong>

              <span>
                Planned reporting methods
              </span>

            </div>


            <div className="stat">

              <strong>
                7
              </strong>

              <span>
                Planned Civic Departments
              </span>

            </div>


            <div className="stat">

              <strong>
                24/7
              </strong>

              <span>
                Planned Citizen Access
              </span>

            </div>

          </div>

        </section>


        {/* =====================================================
            HOW IT WORKS
        ===================================================== */}

        <section
          id="how-it-works"
          className="section"
        >

          <div className="section-heading">

            <span className="section-tag">
              SIMPLE PROCESS
            </span>

            <h2>
              From Complaint to Resolution
            </h2>

            <p>
              CiviFix AI simplifies the entire civic
              grievance journey — from reporting an issue
              to getting it resolved.
            </p>

          </div>


          <div className="process-grid">

            <ProcessCard
              number="01"
              icon={<Camera />}
              title="Report"
              description="Upload a photo, write a description or record a voice grievance."
            />

            <ProcessCard
              number="02"
              icon={<BrainCircuit />}
              title="AI Analysis"
              description="AI identifies the issue, category, severity and priority."
            />

            <ProcessCard
              number="03"
              icon={<Building2 />}
              title="Smart Routing"
              description="The complaint is automatically routed to the right department."
            />

            <ProcessCard
              number="04"
              icon={<CheckCircle2 />}
              title="Resolve"
              description="Authorities act on the issue and citizens can track progress."
            />

          </div>

        </section>


        {/* =====================================================
            CIVIC ISSUES
        ===================================================== */}

        <section
          id="issues"
          className="issues-section"
        >

          <div className="section-heading">

            <span className="section-tag">
              WHAT CAN YOU REPORT?
            </span>

            <h2>
              Common Civic Issues
            </h2>

            <p>
              Spot a problem in your neighbourhood?
              Let CiviFix help get it to the right people.
            </p>

          </div>


          <div className="issues-grid">

            <IssueCard
              icon={<Construction />}
              title="Potholes"
              description="Damaged roads and dangerous potholes."
              className="blue"
            />

            <IssueCard
              icon={<Trash2 />}
              title="Garbage"
              description="Waste accumulation and illegal dumping."
              className="green"
            />

            <IssueCard
              icon={<Droplets />}
              title="Water Leakage"
              description="Leaking pipelines and water wastage."
              className="cyan"
            />

            <IssueCard
              icon={<Lightbulb />}
              title="Streetlights"
              description="Broken or non-functional streetlights."
              className="yellow"
            />

            <IssueCard
              icon={<Route />}
              title="Road Issues"
              description="Damaged roads and civic infrastructure."
              className="orange"
            />

            <IssueCard
              icon={<TreePine />}
              title="Parks & Trees"
              description="Public garden and tree-related issues."
              className="emerald"
            />

          </div>

        </section>


        {/* =====================================================
            VOICE SECTION
        ===================================================== */}

        <section className="voice-section">

          <div className="voice-container">

            <div className="voice-visual">

              <div className="voice-circle">

                <Mic size={42} />

              </div>

              <div className="voice-wave wave-one" />
              <div className="voice-wave wave-two" />
              <div className="voice-wave wave-three" />

            </div>


            <div className="voice-content">

              <span className="section-tag">
                ACCESSIBLE FOR EVERYONE
              </span>

              <h2>
                Can't type?
                <span>
                  Just speak.
                </span>
              </h2>

              <p>

                CiviFix AI supports voice-based grievance
                reporting. Citizens can describe their
                problem in their preferred language instead
                of filling out complicated forms.

              </p>


              <div className="voice-features">

                <div>

                  <CheckCircle2 size={18} />

                  <span>
                    Voice-based complaints
                  </span>

                </div>

                <div>

                  <CheckCircle2 size={18} />

                  <span>
                    Local language support
                  </span>

                </div>

                <div>

                  <CheckCircle2 size={18} />

                  <span>
                    Automatic transcription
                  </span>

                </div>

              </div>


              <button
                className="voice-button"
                onClick={() => navigate("/citizen/voice")}
              >

                <Mic size={18} />

                Try Voice Reporting

              </button>

            </div>

          </div>

        </section>


        {/* =====================================================
            ABOUT / AI
        ===================================================== */}

        <section
          id="about"
          className="section about-section"
        >

          <div className="about-grid">

            <div>

              <span className="section-tag">
                WHY CIVIFIX AI?
              </span>

              <h2>
                Smarter complaints.
                <br />
                Better cities.
              </h2>

              <p>

                Traditional grievance systems treat every
                complaint as an isolated ticket. CiviFix AI
                understands the complaint, location and
                evidence to help authorities focus on what
                actually matters.

              </p>


              <div className="about-points">

                <div>

                  <div className="point-icon">
                    <BrainCircuit size={19} />
                  </div>

                  <div>

                    <strong>
                      AI-Powered Prioritization
                    </strong>

                    <p>
                      Identify high-impact civic issues faster.
                    </p>

                  </div>

                </div>


                <div>

                  <div className="point-icon">
                    <MapPinned size={19} />
                  </div>

                  <div>

                    <strong>
                      Location Intelligence
                    </strong>

                    <p>
                      Understand exactly where issues are occurring.
                    </p>

                  </div>

                </div>


                <div>

                  <div className="point-icon">
                    <Clock3 size={19} />
                  </div>

                  <div>

                    <strong>
                      Faster Resolution
                    </strong>

                    <p>
                      Route complaints directly to responsible departments.
                    </p>

                  </div>

                </div>

              </div>

            </div>


            <div className="about-card">

              <div className="about-card-header">

                <div className="about-card-icon">
                  <BrainCircuit size={24} />
                </div>

                <div>

                  <span>
                    CIVIFIX AI ENGINE
                  </span>

                  <strong>
                    Intelligent Complaint Analysis
                  </strong>

                </div>

              </div>


              <div className="ai-flow">

                <div className="ai-step">

                  <div className="ai-step-icon">
                    <Camera size={19} />
                  </div>

                  <span>
                    Photo / Text / Voice
                  </span>

                </div>


                <div className="ai-line" />


                <div className="ai-step">

                  <div className="ai-step-icon">
                    <BrainCircuit size={19} />
                  </div>

                  <span>
                    AI Analysis
                  </span>

                </div>


                <div className="ai-line" />


                <div className="ai-step">

                  <div className="ai-step-icon">
                    <Building2 size={19} />
                  </div>

                  <span>
                    Department
                  </span>

                </div>


                <div className="ai-line" />


                <div className="ai-step">

                  <div className="ai-step-icon success">
                    <CheckCircle2 size={19} />
                  </div>

                  <span>
                    Resolution
                  </span>

                </div>

              </div>

            </div>

          </div>

        </section>


        {/* =====================================================
            CTA
        ===================================================== */}

        <section className="cta-section">

          <div className="cta-container">

            <div>

              <span>
                MAKE A DIFFERENCE
              </span>

              <h2>
                See an issue?
                <br />
                Report it.
              </h2>

              <p>
                Your report could help make your
                neighbourhood safer, cleaner and better.
              </p>

            </div>


            <button
              className="cta-button"
              onClick={() => navigate("/citizen/report")}
            >

              Report a Civic Issue

              <ArrowRight size={19} />

            </button>

          </div>

        </section>

      </main>


      {/* =====================================================
          FOOTER
      ===================================================== */}

      <Footer />

    </div>

  );
}


/* =========================================================
   PROCESS CARD
========================================================= */

function ProcessCard({
  number,
  icon,
  title,
  description,
}) {

  return (

    <div className="process-card">

      <div className="process-number">
        {number}
      </div>

      <div className="process-icon">
        {icon}
      </div>

      <h3>
        {title}
      </h3>

      <p>
        {description}
      </p>

    </div>

  );

}


/* =========================================================
   ISSUE CARD
========================================================= */

function IssueCard({
  icon,
  title,
  description,
  className,
}) {

  return (

    <div className={`issue-card ${className}`}>

      <div className="issue-icon">
        {icon}
      </div>

      <div>

        <h3>
          {title}
        </h3>

        <p>
          {description}
        </p>

      </div>

      <ChevronRight className="issue-arrow" size={19} />

    </div>

  );

}


export default App;