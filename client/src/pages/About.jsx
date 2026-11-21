import logo from '../assets/logo.png';
import siteConfig from '../config/siteConfig';
import './About.css';

export default function About() {
  return (
    <div className="container">
      <div className="page-hero"><h1>About Us</h1><p>{siteConfig.tagline}</p></div>
      <div className="about-grid">
        <div className="about-logo card"><img src={logo} alt={siteConfig.name} /></div>
        <div className="about-text">
          <h2>Our Story</h2>
          <p>{siteConfig.about}</p>
          <p>Every garment begins with a conversation. We listen, sketch, measure and craft — so that what you wear feels unmistakably yours.</p>
          <ul className="about-points">
            <li>Personalised designs & perfect fitting</li>
            <li>Quality fabrics and meticulous finishing</li>
            <li>On-time delivery for your special day</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
