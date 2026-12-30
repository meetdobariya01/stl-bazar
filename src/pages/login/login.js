  // Login.js — Cookie-based auth + Google redirect params + localStorage user cache
  import React, { useState, useEffect } from "react";
  import { Container, Row, Col, Form, Button, Card } from "react-bootstrap";
  import { motion } from "framer-motion";
  import {
    FaEnvelope,
    FaLock,
    FaGoogle,
    FaEye,
    FaEyeSlash,
    FaExclamationTriangle,
    FaCheckCircle,
  } from "react-icons/fa";
  import "./login.css";
  import Header from "../../components/header/header";
  import Footer from "../../components/footer/footer";
  import axios from "axios";
  import { useNavigate, useLocation } from "react-router-dom";

  const API = process.env.REACT_APP_API_URL || "https://api.native91.com/api";

  // Ensure cookies are sent with every request
  axios.defaults.withCredentials = true;

  // ✅ Normalize + save user (guarantees email + name so Header shows right initial)
  const saveSession = (userObj) => {
    if (userObj) {
      const safeEmail =
        userObj.email || userObj.userEmail || userObj.emailId || userObj.mail || "";
      const safeName =
        userObj.name ||
        userObj.fullName ||
        userObj.firstName ||
        userObj.username ||
        (safeEmail ? safeEmail.split("@")[0] : "User");

      const normalized = {
        ...userObj,
        _id: userObj._id || userObj.id || "",
        email: safeEmail,
        name: safeName,
        provider: userObj.provider || "local",
        profilePicture: userObj.profilePicture || userObj.picture || "",
      };

      const serialized = JSON.stringify(normalized);
      localStorage.setItem("user", serialized);
      localStorage.setItem("userData", serialized);
      console.log("✅ Session saved:", normalized);
    }

    window.dispatchEvent(new Event("userUpdated"));
    window.dispatchEvent(new Event("cartUpdated"));
    window.dispatchEvent(new Event("wishlistUpdated"));
    setTimeout(() => window.dispatchEvent(new Event("userUpdated")), 100);
  };

  const notifyAfterNavigation = () => {
    setTimeout(() => {
      window.dispatchEvent(new Event("userUpdated"));
      window.dispatchEvent(new Event("cartUpdated"));
      window.dispatchEvent(new Event("wishlistUpdated"));
    }, 50);
    setTimeout(() => window.dispatchEvent(new Event("userUpdated")), 300);
  };

  const Login = () => {
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [googleLoading, setGoogleLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [alreadyLoggedIn, setAlreadyLoggedIn] = useState(false);

    const navigate = useNavigate();
    const location = useLocation();

    // ============================================
    // 1. HANDLE GOOGLE REDIRECT (?token=&email=&name=&picture=)
    // ============================================
    useEffect(() => {
      const params = new URLSearchParams(location.search);
      const token = params.get("token");
      const urlEmail = params.get("email");
      const urlName = params.get("name");
      const urlPicture = params.get("picture");
      const error = params.get("error");

      if (error === "already_logged_in") {
        setAlreadyLoggedIn(true);
        setErrorMessage("");
        window.history.replaceState({}, document.title, window.location.pathname);
        return;
      }

      if (error) {
        setErrorMessage("Google login failed. Please try again.");
        window.history.replaceState({}, document.title, window.location.pathname);
        return;
      }

      if (token) {
        // Save token for backward compat with getAuthHeaders
        localStorage.setItem("token", token);

        const userObj = {
          name: urlName || (urlEmail ? urlEmail.split("@")[0] : "User"),
          email: urlEmail || "",
          profilePicture: urlPicture || "",
          provider: "google",
        };

        console.log("💾 OAuth redirect user:", userObj);
        saveSession(userObj);

        window.history.replaceState({}, document.title, "/");
        navigate("/", { replace: true });
        notifyAfterNavigation();
      }
    }, [location.search, navigate]);

    // ============================================
    // 2. ON MOUNT — check cookie session via /auth/me
    // ============================================
    useEffect(() => {
      const checkSession = async () => {
        const params = new URLSearchParams(location.search);
        if (params.get("token")) return; // handled above

        try {
          const res = await axios.get(`${API}/auth/me`, {
            withCredentials: true,
            timeout: 8000,
          });

          if (res.data?.success && res.data?.user) {
            console.log("✅ Active cookie session:", res.data.user);
            setAlreadyLoggedIn(true);
            saveSession(res.data.user);
          }
        } catch (err) {
          setAlreadyLoggedIn(false);
        }
      };
      checkSession();
    }, [location.search]);

    // ============================================
    // 3. Normal login
    // ============================================
    const handleSubmit = async (e) => {
      e.preventDefault();
      setLoading(true);
      setErrorMessage("");

      try {
        const response = await axios.post(
          `${API}/auth/login`,
          { email, password },
          { withCredentials: true }
        );

        if (response.data.success) {
          if (response.data.token) {
            localStorage.setItem("token", response.data.token);
          }
          const userObj = response.data.user || {};
          const safeEmail = userObj.email || email;
          const safeName =
            userObj.name || (safeEmail ? safeEmail.split("@")[0] : "User");

          saveSession({ ...userObj, email: safeEmail, name: safeName });
          setAlreadyLoggedIn(false);
          navigate("/", { replace: true });
          notifyAfterNavigation();
        } else {
          setErrorMessage("Login failed");
        }
      } catch (error) {
        if (
          error.response?.status === 409 &&
          error.response?.data?.code === "ALREADY_LOGGED_IN"
        ) {
          setAlreadyLoggedIn(true);
          setErrorMessage("");
        } else {
          setErrorMessage(
            error.response?.data?.message || "Something went wrong! Try again."
          );
        }
      } finally {
        setLoading(false);
      }
    };

    // ============================================
    // 4. Google redirect login
    // ============================================
    const handleGoogleLogin = () => {
      setErrorMessage("");
      window.location.href = `${API}/auth/google`;
    };

    // ============================================
    // 5. Google One-Tap
    // ============================================
    useEffect(() => {
      if (window.google) {
        window.google.accounts.id.initialize({
          client_id: process.env.REACT_APP_GOOGLE_CLIENT_ID,
          callback: handleGoogleCredentialResponse,
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        const el = document.getElementById("googleLoginBtn");
        if (el) {
          window.google.accounts.id.renderButton(el, {
            theme: "outline",
            size: "large",
            width: "100%",
            text: "signin_with",
            shape: "rectangular",
            logo_alignment: "left",
          });
        }
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const handleGoogleCredentialResponse = async (response) => {
      setGoogleLoading(true);
      setErrorMessage("");

      try {
        const result = await axios.post(
          `${API}/auth/google-verify`,
          { credential: response.credential },
          { withCredentials: true }
        );

        if (result.data.success) {
          if (result.data.token) {
            localStorage.setItem("token", result.data.token);
          }
          const userObj = result.data.user || {};
          const safeEmail = userObj.email || "";
          const safeName =
            userObj.name || (safeEmail ? safeEmail.split("@")[0] : "User");

          saveSession({ ...userObj, email: safeEmail, name: safeName });
          setAlreadyLoggedIn(false);
          navigate("/", { replace: true });
          notifyAfterNavigation();
        } else {
          setErrorMessage("Google login failed");
        }
      } catch (error) {
        if (
          error.response?.status === 409 &&
          error.response?.data?.code === "ALREADY_LOGGED_IN"
        ) {
          setAlreadyLoggedIn(true);
          setErrorMessage("");
        } else {
          setErrorMessage(
            error.response?.data?.message || "Google login failed"
          );
        }
      } finally {
        setGoogleLoading(false);
      }
    };

    // Scroll to top on route change
    const { pathname } = useLocation();
    useEffect(() => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    }, [pathname]);

    return (
      <section className="login-section">
        <Header />
        <Container>
          <Row className="justify-content-center align-items-center min-vh-100 py-5 lexend">
            <Col lg={10}>
              <div className="login-container">
                <div className="login-image-wrapper d-none d-sm-block">
                  <img
                    src="./images/login.webp"
                    alt="Premium Grocery"
                    className="login-side-image"
                  />
                </div>

                <Card className="login-card border-0">
                  <h3 className="text-center mb-4 lexend">Welcome Back</h3>
                  <p className="text-center text-muted mb-4">
                    Login to continue shopping
                  </p>

                  {errorMessage && (
                    <div
                      className="alert alert-danger d-flex align-items-center"
                      role="alert"
                    >
                      <FaExclamationTriangle className="me-2" />
                      <span>{errorMessage}</span>
                      <button
                        type="button"
                        className="btn-close ms-auto"
                        onClick={() => setErrorMessage("")}
                      />
                    </div>
                  )}

                  <Button
                    variant="outline-dark"
                    className="w-100 mt-3 google-login-btn"
                    onClick={handleGoogleLogin}
                    disabled={googleLoading}
                  >
                    <FaGoogle className="me-2" />
                    {googleLoading ? "Loading..." : "Login with Google"}
                  </Button>

                  <div className="divider funnel-sans">OR</div>

                  <Form onSubmit={handleSubmit}>
                    <motion.div
                      initial={{ opacity: 0, x: -30 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.2 }}
                    >
                      <Form.Group className="mb-3 input-group-custom lexend underline-input">
                        <FaEnvelope />
                        <Form.Control
                          className="form-control-custom"
                          type="email"
                          placeholder="Email address"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          required
                        />
                      </Form.Group>
                    </motion.div>

                    <motion.div
                      initial={{ opacity: 0, x: 30 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.3 }}
                    >
                      <Form.Group className="mb-3 input-group-custom lexend underline-input position-relative">
                        <FaLock />
                        <Form.Control
                          className="form-control-custom pe-5"
                          type={showPassword ? "text" : "password"}
                          placeholder="Password"
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          required
                        />
                        <span
                          onClick={() => setShowPassword(!showPassword)}
                          style={{
                            position: "absolute",
                            right: "15px",
                            top: "50%",
                            transform: "translateY(-50%)",
                            cursor: "pointer",
                            color: "#888",
                            zIndex: 10,
                          }}
                        >
                          {showPassword ? <FaEyeSlash /> : <FaEye />}
                        </span>
                      </Form.Group>
                    </motion.div>

                    <motion.div
                      whileHover={{ scale: 1.03 }}
                      whileTap={{ scale: 0.95 }}
                    >
                      <Button
                        type="submit"
                        className="login-btn w-100 mb-3 lexend"
                        disabled={loading}
                      >
                        {loading ? "Logging in..." : "Login"}
                      </Button>
                    </motion.div>
                  </Form>

                  {alreadyLoggedIn && (
                    <div
                      className="already-logged-in-note text-center mt-2 mb-3"
                      role="status"
                    >
                      <FaCheckCircle className="me-2 text-success" />
                      <span>
                        You are already logged in. Please{" "}
                        <a href="/" className="continue-shopping-link">
                          continue shopping
                        </a>
                        .
                      </span>
                    </div>
                  )}

                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                  >
                    <div id="googleLoginBtn" className="google-btn"></div>
                  </motion.div>

                  <div className="text-center mt-4">
                    <span className="text-muted funnel-sans">
                      Don't have an account?
                    </span>
                    <a href="/signup" className="ms-1 register-link lexend">
                      Sign Up
                    </a>
                  </div>
                </Card>
              </div>
            </Col>
          </Row>
        </Container>

        <Footer />
      </section>
    );
  };

  export default Login;
