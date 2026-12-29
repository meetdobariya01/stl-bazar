import React, { useState, useEffect, useRef } from "react";
import { useLocation, NavLink, Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Container,
  Row,
  Col,
  Form,
  Button,
  Alert,
  Spinner,
} from "react-bootstrap";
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
          "Failed to submit application. Please try again.",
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
                <strong>{formData.email}</strong>. Our curation team will review
                your application and get back to you within 3–5 business days.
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
    <div className="ngo-page">
      <Header />

      <section className="ngo-register-section">
        <Container>
          {/* Page heading */}
          <motion.div
            className="ngo-page-heading text-center"
            initial={{ opacity: 0, y: 25 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="ngo-eyebrow">
              {/* F<FaHandsHelping /> */}
               NATIVE91 SOCIAL IMPACT INITIATIVE
            </span>

            <h1>
              Create Impact.
              <span> Grow Together.</span>
            </h1>

            <p>
              Partner with Native91 and bring your purpose-driven products to a
              community that believes in meaningful change.
            </p>
          </motion.div>

          <Row className="g-4 align-items-stretch">
            {/* Registration Form */}
            <Col lg={7}>
              <motion.div
                className="ngo-form-card"
                initial={{ opacity: 0, x: -35 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7 }}
              >
                <div className="ngo-card-heading">
                  <div>
                    <span className="ngo-step-label">PARTNER REGISTRATION</span>
                    <h2>Tell us about your organization</h2>
                    <p>
                      Complete the details below to begin your partnership
                      journey.
                    </p>
                  </div>

                  <div className="ngo-heading-icon">
                    <FaHeart />
                  </div>
                </div>

                {error && (
                  <Alert
                    variant="danger"
                    dismissible
                    onClose={() => setError("")}
                  >
                    {error}
                  </Alert>
                )}

                <Form onSubmit={handleSubmit}>
                  <div className="ngo-form-grid">
                    <Form.Group className="ngo-field">
                      <Form.Label>Full Name *</Form.Label>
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

                    <Form.Group className="ngo-field">
                      <Form.Label>Email Address *</Form.Label>
                      <Form.Control
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleChange}
                        placeholder="name@example.com"
                        isInvalid={!!validationErrors.email}
                      />
                      <Form.Control.Feedback type="invalid">
                        {validationErrors.email}
                      </Form.Control.Feedback>
                    </Form.Group>

                    <Form.Group className="ngo-field">
                      <Form.Label>Phone Number *</Form.Label>
                      <Form.Control
                        type="tel"
                        name="phoneNumber"
                        value={formData.phoneNumber}
                        onChange={(e) => {
                          const value = e.target.value
                            .replace(/\D/g, "")
                            .slice(0, 10);
                          handleChange({
                            target: {
                              name: "phoneNumber",
                              value,
                            },
                          });
                        }}
                        placeholder="Enter 10-digit mobile number"
                        isInvalid={!!validationErrors.phoneNumber}
                      />
                      <Form.Control.Feedback type="invalid">
                        {validationErrors.phoneNumber}
                      </Form.Control.Feedback>
                    </Form.Group>

                    <Form.Group className="ngo-field">
                      <Form.Label>Organization Name *</Form.Label>
                      <Form.Control
                        type="text"
                        name="organizationName"
                        value={formData.organizationName}
                        onChange={handleChange}
                        placeholder="Enter organization name"
                        isInvalid={!!validationErrors.organizationName}
                      />
                      <Form.Control.Feedback type="invalid">
                        {validationErrors.organizationName}
                      </Form.Control.Feedback>
                    </Form.Group>

                    <Form.Group className="ngo-field ngo-field-full">
                      <Form.Label>Primary Product Category *</Form.Label>
                      <Form.Select
                        name="category"
                        value={formData.category}
                        onChange={handleChange}
                        isInvalid={!!validationErrors.category}
                      >
                        <option value="">Choose your primary category</option>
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

                    <Form.Group className="ngo-field ngo-field-full">
                      <Form.Label>Tell us about your mission *</Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={5}
                        name="causeDescription"
                        value={formData.causeDescription}
                        onChange={handleChange}
                        placeholder="Share your organization's mission, the communities you support, and the positive impact you create..."
                        isInvalid={!!validationErrors.causeDescription}
                      />
                      <div className="ngo-text-count">
                        {formData.causeDescription.length} characters
                        <span>Minimum 20 characters</span>
                      </div>
                      <Form.Control.Feedback type="invalid">
                        {validationErrors.causeDescription}
                      </Form.Control.Feedback>
                    </Form.Group>
                  </div>

                  <div className="ngo-privacy-box">
                    <FaShieldAlt />
                    <div>
                      <strong>Your information is secure</strong>
                      <p>
                        We respect your privacy and use your information only
                        for partnership-related communication.
                      </p>
                    </div>
                  </div>

                  <div className="ngo-terms">
                    <Form.Check
                      type="checkbox"
                      id="termsAgreement"
                      checked={agreed}
                      onChange={(e) => setAgreed(e.target.checked)}
                      label={
                        <span>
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
                        </span>
                      }
                    />
                  </div>

                  <Button
                    type="submit"
                    className="ngo-submit-btn w-100"
                    disabled={loading || !agreed}
                  >
                    {loading ? (
                      <>
                        <Spinner size="sm" animation="border" />
                        <span>Submitting Application...</span>
                      </>
                    ) : (
                      <>
                        Submit Partnership Application
                        <FaArrowRight />
                      </>
                    )}
                  </Button>

                  <p className="ngo-form-footer">
                    By submitting, you agree to be contacted by the Native91
                    partnership team.
                  </p>
                </Form>
              </motion.div>
            </Col>

            {/* Information Panel */}
            <Col lg={5}>
              <motion.div
                className="ngo-benefits-card"
                initial={{ opacity: 0, x: 35 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.7 }}
              >
                <div className="ngo-benefits-top">
                  <span className="ngo-benefits-label">WHY NATIVE91?</span>

                  <h2>
                    Your purpose deserves
                    <span> a bigger platform.</span>
                  </h2>

                  <p>
                    Join a curated community where thoughtful products,
                    meaningful stories, and positive impact come together.
                  </p>
                </div>

                <div className="ngo-benefit-list">
                  <div className="ngo-benefit-item">
                    <div className="ngo-benefit-icon">
                      <FaHeart />
                    </div>
                    <div>
                      <h5>Purpose-Driven Marketplace</h5>
                      <p>
                        Connect with customers who value meaningful products and
                        responsible businesses.
                      </p>
                    </div>
                  </div>

                  <div className="ngo-benefit-item">
                    <div className="ngo-benefit-icon">
                      <FaLeaf />
                    </div>
                    <div>
                      <h5>Curated Product Experience</h5>
                      <p>
                        Showcase your products in a marketplace focused on
                        quality and authenticity.
                      </p>
                    </div>
                  </div>

                  <div className="ngo-benefit-item">
                    <div className="ngo-benefit-icon">
                      <FaShoppingBag />
                    </div>
                    <div>
                      <h5>Greater Brand Visibility</h5>
                      <p>
                        Introduce your organization and products to a wider
                        audience.
                      </p>
                    </div>
                  </div>

                  <div className="ngo-benefit-item">
                    <div className="ngo-benefit-icon">
                      <FaUsers />
                    </div>
                    <div>
                      <h5>Community & Collaboration</h5>
                      <p>
                        Become part of a network of organizations working
                        towards positive change.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="ngo-process-box">
                  <h4>Your Partnership Journey</h4>

                  <div className="ngo-process-step">
                    <span>01</span>
                    <p>Submit your application</p>
                  </div>

                  <div className="ngo-process-step">
                    <span>02</span>
                    <p>Application review by our team</p>
                  </div>

                  <div className="ngo-process-step">
                    <span>03</span>
                    <p>Complete onboarding</p>
                  </div>

                  <div className="ngo-process-step">
                    <span>04</span>
                    <p>Get approved and go live</p>
                  </div>
                </div>

                <div className="ngo-support-box">
                  <div className="ngo-support-icon">
                    <FaHeadset />
                  </div>
                  <div>
                    <h5>Need assistance?</h5>
                    <p>Our team is happy to help you get started.</p>
                    <Link to="/contactus">
                      Contact Support <FaArrowRight />
                    </Link>
                  </div>
                </div>

                <div className="ngo-faq-link">
                  <FaQuestion />
                  <span>Have questions?</span>
                  <NavLink to="/faqseller">Explore FAQs</NavLink>
                </div>
              </motion.div>
            </Col>
          </Row>

          <div className="ngo-bottom-note text-center">
            <FaCheckCircle />
            <span>Building a more conscious marketplace, together.</span>
          </div>
        </Container>
      </section>

      <Footer />
    </div>
  );
};

export default NgoRegister;
