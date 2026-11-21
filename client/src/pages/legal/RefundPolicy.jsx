import LegalPage from './LegalPage';

export default function RefundPolicy() {
  return (
    <LegalPage title="Refund & Exchange Policy" updated="9 June 2026">
      <p className="intro">At Kannikaa Boutique, we handpick every piece with love. If something isn’t right, we’re here to help.</p>

      <h2>Size/Fit Issues &amp; Exchanges</h2>
      <ol>
        <li><b>7-Day Exchange:</b> We offer exchange for size/fit issues within 7 days of delivery. Item must be unused, unwashed, with original tags &amp; bill.</li>
        <li><b>One-Time Exchange:</b> Only 1 exchange per order. Return shipping cost ₹100 is borne by customer. If our mistake, we cover it.</li>
        <li><b>No Exchange On:</b> Sale items, lingerie, earrings, accessories, and customized/blouse-stitching orders.</li>
      </ol>

      <h2>Damaged/Defective/Wrong Item</h2>
      <p>Contact us within 48 hours of delivery with unboxing video + photos on WhatsApp <a href="https://wa.me/919994166177" target="_blank" rel="noreferrer">9994166177</a>. We’ll arrange free pickup and offer replacement or full refund.</p>

      <h2>Cancellations</h2>
      <p>Cancel within 2 hours of placing order by calling <a href="tel:+919994166177">9994166177</a>. Once packed/shipped, we can’t cancel.</p>

      <h2>Refund Process</h2>
      <ol>
        <li>Approved refunds are initiated within 5-7 business days via the original payment method, subject to the applicable payment arrangement.</li>
        <li>Bank may take additional 2-5 days to credit the amount.</li>
        <li>Exchange shipping cost, if applicable, will be deducted from refund.</li>
      </ol>
      <p className="note">We currently accept payments through manual UPI (QR code) and verify them ourselves. Approved refunds are therefore sent back by UPI to the UPI ID or mobile number you share with us on WhatsApp, and we will confirm once the refund has been sent.</p>

      <h2>How to Start a Return/Exchange</h2>
      <p>WhatsApp us at <a href="https://wa.me/919994166177" target="_blank" rel="noreferrer">9994166177</a> with Order ID + issue + photos. You can also raise a request from <b>My Account → Returns &amp; Exchanges</b> once your order is delivered.</p>

      <h2>Contact</h2>
      <address>
        Kannika Parameswari. G<br />
        Kannikaa Boutique<br />
        Shop No: 3, Aparna Tower, Bypass Road, Madurai - 625016<br />
        <a href="mailto:kannikaaboutique@gmail.com">kannikaaboutique@gmail.com</a>
      </address>
    </LegalPage>
  );
}
