import LegalPage from './LegalPage';

export default function PrivacyPolicy() {
  return (
    <LegalPage title="Privacy Policy" updated="9 June 2026">
      <h2>1. What We Collect</h2>
      <p>To deliver your order, we collect:</p>
      <ul>
        <li>Name</li><li>Phone</li><li>Shipping address</li><li>Email</li><li>Order details</li><li>Payment transaction reference</li><li>Payment proof screenshot</li>
      </ul>
      <p>We do not store customers’ UPI PINs, passwords or bank login credentials.</p>

      <h2>2. Why We Collect It</h2>
      <ul>
        <li>To process orders and ship products.</li>
        <li>To send order updates on WhatsApp/SMS.</li>
        <li>To provide customer support and handle returns.</li>
        <li>To improve our collections and website experience via analytics cookies.</li>
      </ul>

      <h2>3. Who We Share With</h2>
      <ul>
        <li><b>Delivery Partners:</b> To ship your order.</li>
        <li><b>Hosting and storage providers:</b> To operate the website and store necessary information.</li>
        <li>We never sell your personal data.</li>
      </ul>

      <h2>4. Data Security &amp; Retention</h2>
      <p>Customer information and order details are stored securely.</p>
      <p>Payment screenshots and customer information are only accessible to authorized administrators and relevant systems.</p>
      <p>We retain records only for applicable legal and business requirements, and delete or anonymize information when no longer required, subject to legal obligations.</p>

      <h2>5. Your Rights</h2>
      <p>To view, update, or request deletion of your personal data, WhatsApp us at <a href="https://wa.me/919994166177" target="_blank" rel="noreferrer">9994166177</a> or email <a href="mailto:kannikaaboutique@gmail.com">kannikaaboutique@gmail.com</a>.</p>

      <h2>6. Cookies</h2>
      <p>We use cookies for cart, login, and website analytics where applicable.</p>

      <h2>7. Grievance Officer</h2>
      <address>
        Name: Kannika Parameswari. G<br />
        Phone: <a href="tel:+919994166177">9994166177</a><br />
        Email: <a href="mailto:kannikaaboutique@gmail.com">kannikaaboutique@gmail.com</a><br />
        Address: Shop No: 3, Aparna Tower, Bypass Road, Madurai - 625016.
      </address>
    </LegalPage>
  );
}
