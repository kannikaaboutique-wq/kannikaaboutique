import siteConfig from '../config/siteConfig';
import './Contact.css';

export default function Contact() {
  const { address, phone, email, hours, whatsapp } = siteConfig;
  const items = [
    { icon: '📍', title: 'Visit Us', text: address },
    { icon: '📞', title: 'Call Us', text: phone, href: `tel:${phone.replace(/\s/g, '')}` },
    { icon: '✉️', title: 'Email', text: email, href: `mailto:${email}` },
    { icon: '🕙', title: 'Opening Hours', text: hours },
  ];
  return (
    <div className="container">
      <div className="page-hero"><h1>Contact Us</h1><p>We would love to hear from you. Reach out to book a consultation.</p></div>
      <div className="contact-grid">
        {items.map((i) => (
          <div className="card contact-card" key={i.title}>
            <div className="h-icon">{i.icon}</div>
            <h3>{i.title}</h3>
            {i.href ? <a href={i.href}>{i.text}</a> : <p>{i.text}</p>}
          </div>
        ))}
      </div>
      <div className="contact-cta">
        <a className="btn btn-primary" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer">Chat on WhatsApp</a>
      </div>
    </div>
  );
}
