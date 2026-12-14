import "./footer.css";

const Footer = () => {
  return (
      <footer className="footer">
        <div className="footer-inner">
          <div className="footer-grid">
            <div className="footer-brand">
              <h3>
                <span className="brand-footer-logo"><img src="/logo.png" alt="ॐ" /></span>
                छत्तीसगढ़ ग्रामीण साधना केंद्र
              </h3>

              <p>
                आध्यात्मिक विकास और ग्रामीण साधना का प्रमाणिक
                एवं भरोसेमंद स्थान।
              </p>

              <a
                href="https://www.youtube.com/@cg-gramin-shadhna-kendra"
                target="_blank"
                rel="noopener noreferrer"
                className="footer-youtube"
              >
                ▶ @cg-gramin-shadhna-kendra
              </a>
            </div>

            <div className="footer-column">
              <h4>संपर्क विवरण</h4>
              <p>♧ &nbsp; +91 6268460284</p>
              <p>◉ &nbsp; +91 6268460284 (व्हाट्सएप)</p>
              <p>◷ &nbsp; समय: सुबह 8:00 से रात्रि 9:00 तक</p>
            </div>

            <div className="footer-column">
              <h4>स्थान</h4>
              <p>⌖ &nbsp; छत्तीसगढ़ ग्रामीण साधना केंद्र,</p>
              <p className="footer-address">
                छत्तीसगढ़, भारत
              </p>
            </div>
          </div>

          <div className="footer-bottom">
            <p>
              © {new Date().getFullYear()} छत्तीसगढ़ ग्रामीण साधना केंद्र.
              सर्वाधिकार सुरक्षित।
            </p>
            <p>सभी साधनाएँ व्यक्तिगत मार्गदर्शन हेतु हैं।</p>
          </div>
        </div>
      </footer>
    );
    };

 export default Footer;
