import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import "./cookies.css";

const Cookies = () => {
  const [show, setShow] = useState(false);

  const API = process.env.REACT_APP_API_URL || "http://localhost:9000/api";

  useEffect(() => {
    if (!localStorage.getItem("cookieConsent")) {
      const timer = setTimeout(() => setShow(true), 2000);
      return () => clearTimeout(timer);
    }
  }, []);

  const saveConsentToDB = async (status) => {
    try {
      const guestId = localStorage.getItem("guestId") || "Unknown Guest";

      await axios.post(
        `${API}/cookie-consent/save`,
        {
          consentStatus: status,
          guestId,
        },
        { withCredentials: true },
      );

      console.log(`Consent '${status}' saved to DB`);
    } catch (error) {
      console.error("Failed to save consent to DB:", error);
    }
  };

  const handleConsent = async (status) => {
    localStorage.setItem("cookieConsent", status);
    setShow(false);

    await saveConsentToDB(status);

    if (status === "declined") {
      localStorage.removeItem("user");
      localStorage.removeItem("userData");
      window.dispatchEvent(new Event("userUpdated"));
    }
  };

  return (
    <>
      <div className={`cookie-banner-backdrop ${show ? "show" : ""}`} />

      <div className={`cookie-banner-container ${show ? "show" : ""}`}>
        <div className="cookie-banner-card d-flex align-items-center justify-content-between">
          <div className="cookie-banner-body d-flex align-items-start flex-grow-1">
            <div className="cookie-banner-icon-container d-flex align-items-center justify-content-center">
              <span role="img" aria-label="cookie">
                🍪
              </span>
            </div>

            <div className="cookie-banner-text flex-grow-1">
              <h5 className="cookie-banner-title">Cookie Consent</h5>

              <p className="cookie-banner-desc">
                We use cookies to improve your shopping experience, remember
                your cart, and analyze our website traffic. By clicking "Accept
                All", you consent to our use of cookies. Read our{" "}
                <Link to="/privacypolicy" className="cookie-policy-link">
                  Privacy Policy
                </Link>{" "}
                for details.
              </p>
            </div>
          </div>

          <div className="cookie-banner-actions d-flex align-items-center">
            <button
              type="button"
              className="cookie-btn cookie-btn-decline"
              onClick={() => handleConsent("declined")}
            >
              Decline
            </button>

            <button
              type="button"
              className="cookie-btn cookie-btn-accept"
              onClick={() => handleConsent("accepted")}
            >
              Accept All
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default Cookies;
