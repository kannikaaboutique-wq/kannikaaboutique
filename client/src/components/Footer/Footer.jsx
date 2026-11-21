import { Link } from 'react-router-dom';
import logo from '../../assets/logo.png';
import siteConfig from '../../config/siteConfig';
import './Footer.css';

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d={d} /></svg>
);
const icons = {
  facebook: 'M13.5 21v-8h2.7l.4-3.2h-3.1V7.8c0-.9.3-1.5 1.6-1.5h1.7V3.4c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.5-4 4.1v2.4H7.700V13h2.700v8h3.100z',
  instagram: 'M7.800 2h8.400A5.800 5.800 0 0 1 22 7.800v8.400a5.800 5.800 0 0 1-5.800 5.800H7.800A5.800 5.800 0 0 1 2 16.200V7.800A5.800 5.800 0 0 1 7.800 2zm-.2 2A3.600 3.600 0 0 0 4 7.600v8.800A3.600 3.600 0 0 0 7.600 20h8.800a3.600 3.600 0 0 0 3.600-3.600V7.600A3.600 3.600 0 0 0 16.400 4H7.600zM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6zm5.200-3.300a1.200 1.200 0 1 1 0 2.400 1.200 1.200 0 0 1 0-2.400z',
  whatsapp: 'M12 2a10 10 0 0 0-8.600 15.100L2 22l5-1.300A10 10 0 1 0 12 2zm0 18.200c-1.500 0-3-.4-4.200-1.200l-.3-.2-3 .8.8-2.900-.2-.3A8.200 8.200 0 1 1 12 20.200zm4.500-6.100c-.2-.1-1.500-.7-1.700-.8-.2-.1-.4-.1-.6.100l-.8 1c-.1.200-.3.200-.5.100-1.400-.7-2.400-1.300-3.300-2.900-.2-.3.200-.3.700-1.100.1-.1 0-.3 0-.4l-.8-1.800c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.100-.7.300-.2.300-.9.900-.9 2.100s.9 2.500 1 2.700c.1.200 1.800 2.800 4.400 3.900 1.600.7 2.300.7 3.100.6.500-.1 1.500-.6 1.700-1.200.2-.6.200-1.100.2-1.200-.1-.2-.2-.2-.5-.4z',
};

export default function Footer() {
  const { name, about, address, phone, email, hours, whatsapp, social } = siteConfig;
  return (
    <footer className="footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <img src={logo} alt={name} className="footer-logo" />
          <p>{about}</p>
        </div>
        <div>
          <h4>Quick Links</h4>
          <ul>
            <li><Link to="/">Home</Link></li>
            <li><Link to="/collections">Collections</Link></li>
            <li><Link to="/about">About</Link></li>
            <li><Link to="/contact">Contact</Link></li>
          </ul>
          <h4 style={{ marginTop: 18 }}>Policies</h4>
          <ul>
            <li><Link to="/refund-policy">Refund &amp; Exchange Policy</Link></li>
            <li><Link to="/terms-and-conditions">Terms &amp; Conditions</Link></li>
            <li><Link to="/privacy-policy">Privacy Policy</Link></li>
          </ul>
        </div>
        <div>
          <h4>Contact</h4>
          <ul className="footer-contact">
            <li>{address}</li>
            <li><a href={`tel:${phone.replace(/\s/g, '')}`}>{phone}</a></li>
            <li><a href={`mailto:${email}`}>{email}</a></li>
            <li>{hours}</li>
          </ul>
          <div className="social">
            <a href={social.facebook} target="_blank" rel="noreferrer" aria-label="Facebook"><Icon d={icons.facebook} /></a>
            <a href={social.instagram} target="_blank" rel="noreferrer" aria-label="Instagram"><Icon d={icons.instagram} /></a>
            <a href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer" aria-label="WhatsApp"><Icon d={icons.whatsapp} /></a>
          </div>
        </div>
      </div>
      <div className="footer-bottom">© {new Date().getFullYear()} {name}. All rights reserved.</div>
    </footer>
  );
}
