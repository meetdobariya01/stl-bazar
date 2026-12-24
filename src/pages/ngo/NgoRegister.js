import React, { useState, useEffect, useRef } from "react";
import { useLocation, NavLink, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Container, Row, Col, Form, Button, Alert, Spinner } from "react-bootstrap";
import {
  FaHandsHelping,
  FaHeart,
  FaLeaf,
  FaShoppingBag,
  FaShieldAlt,
  FaHeadset,
  FaCheckCircle,
  FaQuestion,
  FaArrowRight,
  FaAward,
  FaRocket,
  FaBullhorn,
  FaBookOpen,
  FaCalendarAlt,
  FaMedal,
  FaUsers,
} from "react-icons/fa";
import axios from "axios";
import Header from "../../components/header/header";
import Footer from "../../components/footer/footer";
import "./ngoRegister.css";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:9000/api";

// Must match the enum in the Ngo Mongoose schema
const NGO_CATEGORIES = [
  "Handmade Products",
  "Art & Craft",
  "Food & Gourmet",
  "Home Décor",
  "Sustainable Products",
  "Gifts & Hampers",
  "Community-Made Products",
  "Other",
];

const benefits = [
  {
    icon: <FaAward />,
    title: "Permanent",
    subtitle: '"Founding Partner" Badge',
  },
  {
    icon: <FaRocket />,
    title: "Priority Access",
    subtitle: "to New Platform Features",
  },
  {
    icon: <FaBullhorn />,
    title: "Invitations",
    subtitle: "to Exclusive Campaigns & Events",
  },
  {
    icon: <FaCalendarAlt />,
    title: "Early Access",
    subtitle: "to Seasonal Promotions",
  },
  {
    icon: <FaBookOpen />,
    title: "Preferential",
    subtitle: "Editorial Stories & Brand Showcases",
  },
];

const journeySteps = [
  {
    number: "01.",
    title: "Apply",
    description:
      "Submit your organization's details and tell us about your cause.",
  },
  {
    number: "02.",
    title: "Get Curated",
    description:
      "Our team reviews your application against our social impact standards.",
  },
  {
    number: "03.",
    title: "Get Onboarded",
    description:
      "Complete documentation and set up your partner account to list products.",
  },
  {
    number: "04.",
    title: "Go Live",
    description:
      "Get your products approved and start creating impact on Native91.",
  },
];

const NgoRegister = () => {
  const { pathname } = useLocation();
  const registrationRef = useRef(null);
  const [agreed, setAgreed] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);

  // Form state – matches the Ngo schema fields
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phoneNumber: "",
    organizationName: "",
    category: "",
    causeDescription: "",
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [validationErrors, setValidationErrors] = useState({});
  const [submittedData, setSubmittedData] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (validationErrors[name]) {
      setValidationErrors((prev) => ({ ...prev, [name]: "" }));
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.fullName.trim()) {
      errors.fullName = "Full name is required";
    }

    if (!formData.email.trim()) {
      errors.email = "Email address is required";
    } else if (!/\S+@\S+\.\S+/.test(formData.email)) {
      errors.email = "Email address is invalid";
    }

    if (!formData.phoneNumber.trim()) {
      errors.phoneNumber = "Phone number is required";
    } else if (!/^\d{10}$/.test(formData.phoneNumber)) {
      errors.phoneNumber = "Phone number must be 10 digits";
    }

    if (!formData.organizationName.trim()) {
      errors.organizationName = "Organization name is required";
    }

    if (!formData.category) {
      errors.category = "Please select a product category";
    }

    if (!formData.causeDescription.trim()) {
      errors.causeDescription = "Please describe your cause or mission";
    } else if (formData.causeDescription.trim().length < 20) {
      errors.causeDescription =
        "Please provide at least 20 characters describing your cause";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) return;

    setLoading(true);
    setError("");

    try {
      const response = await axios.post(`${API_URL}/ngos/register`, {
        fullName: formData.fullName,
        email: formData.email,
        phoneNumber: formData.phoneNumber,
        organizationName: formData.organizationName,
        category: formData.category,
        causeDescription: formData.causeDescription,
      });

      if (response.data.success) {
        setSubmittedData(response.data.data);
        setSuccess(true);
      }
    } catch (err) {
      console.error("NGO registration error:", err);
      setError(
        err.response?.data?.message ||
          "Failed to submit application. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ============================================================
  // SUCCESS SCREEN
  // ============================================================
  if (success) {
    return (
      <div>
        <Header />
        <div className="ngo-register-section lexend">
          <Container>
            <div className="success-container text-center py-5">
              <FaCheckCircle
                className="success-icon"
                size={80}
                color="#0f5132"
              />
              <h2 className="mt-4">Application Submitted!</h2>
              <p className="mt-3">
                Thank you for applying to the{" "}
                <strong>Native91 Social Impact Initiative</strong>.
              </p>
              <p>
                We have sent a confirmation email to{" "}
                <strong>{formData.email}</strong>. Our curation team will
                review your application and get back to you within 3–5 business
                days.
              </p>
              {submittedData?.id && (
                <p className="text-muted small">
                  Your Application ID: <strong>{submittedData.id}</strong>
                </p>
              )}
              <div className="mt-3 d-flex justify-content-center gap-3">
                <Button
                  variant="dark"
                  className="p-2"
                  onClick={() => window.location.reload()}
                >
                  Register Another Organization
                </Button>
                <Button
                  variant="outline-dark"
                  className="p-2"
                  onClick={() => (window.location.href = "/")}
                >
                  Back to Home
                </Button>
              </div>
            </div>
          </Container>
        </div>
        <Footer />
      </div>
    );
  }

  // ============================================================
  // REGISTRATION FORM
  // ============================================================
  return (
    <div>
      <Header />

      <section className="ngo-banner">
        <img
          src="./images/sell.webp"
          alt="NGO Partnership Banner"
          className="banner-image"
        />
      </section>

      <section
        ref={registrationRef}
        id="ngo-registration-form"
        className="ngo-register-section lexend"
      >
        <Container>
          <div className="ngo-wrapper">
            <Row className="g-0 align-items-center">
              <Col lg={7}>
                <div className="ngo-form-box">
                  <h1 className="funnel-sans">
                    Partner With Native91 Social Impact
                  </h1>
                  <p>
                    Share your organization's details and tell us about your
                    cause. Our curation team will review your application.
                  </p>

                  {error && (
                    <Alert
                      variant="danger"
                      onClose={() => setError("")}
                      dismissible
                    >
                      {error}
                    </Alert>
                  )}

                  <Form onSubmit={handleSubmit}>
                    <Form.Group className="mb-4 input-details">
                      <Form.Label>Your Full Name *</Form.Label>
                      <Form.Control
                        type="text"
                        name="fullName"
                        value={formData.fullName}
                        onChange={handleChange}
                        placeholder="Enter your full name"
                        isInvalid={!!validationErrors.fullName}
                      />
                      <Form.Control.Feedback type="invalid">
                        {validationErrors.fullName}
                      </Form.Control.Feedback>
                    </Form.Group>

                    <Form.Group className="mb-4 input-details">
                      <Form.Label>Email Address *</Form.Label>
                      <Form.Control
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="Enter your email address"
                        isInvalid={!!validationErrors.email}
                      />
                      <Form.Control.Feedback type="invalid">
                        {validationErrors.email}
                      </Form.Control.Feedback>
                      <Form.Text className="text-muted">
                        We'll send a confirmation and updates to this email.
                      </Form.Text>
                    </Form.Group>

                    <Form.Group className="mb-4 input-details">
                      <Form.Label>Phone Number *</Form.Label>
                      <Form.Control
                        type="tel"
                        name="phoneNumber"
                        value={formData.phoneNumber}
                        onChange={handleChange}
                        placeholder="Enter your 10-digit phone number"
                        isInvalid={!!validationErrors.phoneNumber}
                      />
                      <Form.Control.Feedback type="invalid">
                        {validationErrors.phoneNumber}
                      </Form.Control.Feedback>
                    </Form.Group>

                    <Form.Group className="mb-4 input-details">
                      <Form.Label>Organization Name *</Form.Label>
                      <Form.Control
                        type="text"
                        name="organizationName"
                        value={formData.organizationName}
                        onChange={handleChange}
                        placeholder="Enter your NGO / organization name"
                        isInvalid={!!validationErrors.organizationName}
                      />
                      <Form.Control.Feedback type="invalid">
                        {validationErrors.organizationName}
                      </Form.Control.Feedback>
                    </Form.Group>

                    <Form.Group className="mb-4 input-details">
                      <Form.Label>Primary Product Category *</Form.Label>
                      <Form.Select
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        isInvalid={!!validationErrors.category}
                      >
                        <option value="">Select a category</option>
                        {NGO_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </Form.Select>
                      <Form.Control.Feedback type="invalid">
                        {validationErrors.category}
                      </Form.Control.Feedback>
                    </Form.Group>

                    <Form.Group className="mb-4 input-details">
                      <Form.Label>Cause / Mission Description *</Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={4}
                        name="causeDescription"
                        value={formData.causeDescription}
                        onChange={handleChange}
                        placeholder="Tell us about your organization's mission, the communities you support, and the impact you create."
                        isInvalid={!!validationErrors.causeDescription}
                      />
                      <Form.Control.Feedback type="invalid">
                        {validationErrors.causeDescription}
                      </Form.Control.Feedback>
                    </Form.Group>

                    <div className="privacy-note d-flex align-items-center gap-2">
                      <FaShieldAlt />
                      <span>
                        We respect your privacy. Your information is safe with
                        us.
                      </span>
                    </div>

                    <div className="privacy-note d-flex align-items-start gap-2 mb-4">
                      <input
                        type="checkbox"
                        id="termsAgreement"
                        className="terms-checkbox"
                        checked={agreed}
                        onChange={(e) => setAgreed(e.target.checked)}
                        required
                      />
                      <label htmlFor="termsAgreement" className="terms-label">
                        I agree to the{" "}
                        <a
                          href="/terms-and-conditions"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Terms & Conditions
                        </a>{" "}
                        and{" "}
                        <a
                          href="/privacypolicy"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Privacy Policy
                        </a>
                        .
                      </label>
                    </div>

                    <Button
                      type="submit"
                      className="create-btn w-100"
                      disabled={loading || !agreed}
                      style={{ padding: "12px" }}
                    >
                      {loading ? (
                        <Spinner size="sm" animation="border" />
                      ) : (
                        "Submit Application"
                      )}
                    </Button>
                  </Form>
                </div>
              </Col>

              <Col lg={5}>
                <div className="ngo-info-box p-4">
                  <div className="top-icon mb-3">
                    <FaHandsHelping size={40} />
                  </div>

                  <h2 className="mb-4">Why partner with Native91?</h2>

                  <div className="info-item d-flex gap-3 mb-4">
                    <div className="icon-box-ordercomplate">
                      <FaHeart size={24} />
                    </div>
                    <div>
                      <h5>Purpose-driven marketplace</h5>
                      <p>Every sale contributes to meaningful impact</p>
                    </div>
                  </div>

                  <div className="info-item d-flex gap-3 mb-4">
                    <div className="icon-box-ordercomplate">
                      <FaLeaf size={24} />
                    </div>
                    <div>
                      <h5>Curated to maintain quality</h5>
                      <p>Carefully selected organizations and products</p>
                    </div>
                  </div>

                  <div className="info-item d-flex gap-3 mb-4">
                    <div className="icon-box-ordercomplate">
                      <FaShoppingBag size={24} />
                    </div>
                    <div>
                      <h5>Better visibility</h5>
                      <p>Reach customers with enhanced exposure</p>
                    </div>
                  </div>

                  <div className="info-item d-flex gap-3 mb-4">
                    <div className="icon-box-ordercomplate">
                      <FaUsers size={24} />
                    </div>
                    <div>
                      <h5>Community of changemakers</h5>
                      <p>Join a network of purpose-led brands</p>
                    </div>
                  </div>

                  <div className="support-card d-flex gap-3 p-3 bg-light rounded mt-4">
                    <FaHeadset size={30} />
                    <div>
                      <h5>Need help getting started?</h5>
                      <p>Our team is here for you.</p>
                      <Link to="/contactus">Contact Support →</Link>
                    </div>
                  </div>

                  <div className="support-card d-flex gap-3 p-3 bg-light rounded mt-4">
                    <FaQuestion size={30} />
                    <div>
                      <h5>Frequently Asked Questions</h5>
                      <NavLink to="/faqseller" className="your-class-name">
                        FAQs → 
                      </NavLink>
                    </div>
                  </div>
                </div>
              </Col>
            </Row>
          </div>
        </Container>
      </section>

      <section className="benefits-section lexend">
        <Container>
          <motion.div
            className="benefits-wrapper"
            initial={{ opacity: 0, y: 70 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            viewport={{ once: true }}
          >
            <div className="benefits-heading">
              <div className="line"></div>
              <div className="heading-center-pricing">
                <div className="heading-icon">
                  <FaMedal />
                </div>
                <h2>FOUNDING PARTNER BENEFITS</h2>
                <p>PERMANENT</p>
              </div>
              <div className="line"></div>
            </div>

            <Row className="g-0 mt-5">
              {benefits.map((item, index) => (
                <Col lg={true} md={4} sm={3} xs={true} key={index}>
                  <motion.div
                    className="benefit-card"
                    whileHover={{ y: -10, scale: 1.05 }}
                    transition={{ duration: 0.3 }}
                  >
                    <div className="benefit-icon">{item.icon}</div>
                    <h5>{item.title}</h5>
                    <p>{item.subtitle}</p>
                  </motion.div>
                </Col>
              ))}
            </Row>
          </motion.div>
        </Container>
      </section>

      <section className="native-journey-section">
        <div className="container-fluid px-4 px-lg-5">
          <motion.div
            className="native-journey-heading text-center"
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.8 }}
          >
            <h2>Your Journey to Native91</h2>
            <p>
              A SIMPLE, CURATED PROCESS TO BRING YOUR ORGANIZATION TO A WIDER
              AUDIENCE.
            </p>
          </motion.div>

          <div className="row native-journey-row">
            {journeySteps.map((step, index) => (
              <motion.div
                className="col-12 col-sm-6 col-lg-3 native-journey-column"
                key={step.number}
                initial={{ opacity: 0, y: 35 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.7, delay: index * 0.15 }}
              >
                <div className="native-journey-card">
                  <div className="native-journey-number">{step.number}</div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="interested-section">
        <div className="container">
          <div className="interested-content text-center">
            <span className="interested-subtitle">LET'S MAKE IT SPECIAL</span>
            <h2>
              Discover Something
              <span className="ms-2">Truly Meaningful.</span>
            </h2>
            <p>
              Let us help you find the perfect piece. Share your interest with
              us and we'll help you make it yours.
            </p>
            <button
              type="button"
              className="create-btn w-auto text-light px-3"
              onClick={() => {
                registrationRef.current?.scrollIntoView({
                  behavior: "smooth",
                  block: "start",
                });
              }}
            >
              I'm Interested{" "}
              <span className="ms-2">
                {" "}
                <FaArrowRight />{" "}
              </span>
            </button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default NgoRegister;