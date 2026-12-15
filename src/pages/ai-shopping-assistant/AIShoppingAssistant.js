import React, { useState, useRef, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  FaRobot,
  FaXmark,
  FaMinus,
  FaArrowUp,
  FaWandMagicSparkles,
  FaGift,
  FaLeaf,
  FaHouse,
  // FaBirthdayCake,
} from "react-icons/fa6";

import ProductCard from "./ProductCard.js";
import "./AIShoppingAssistant.css";

const API_URL = process.env.REACT_APP_API_URL || "http://localhost:5000";

const suggestedPrompts = [
  {
    title: "Find an eco-friendly gift",
    subtitle: "Discover sustainable gifts under ₹1,000",
    icon: <FaLeaf />,
  },
  {
    title: "Handmade home decor",
    subtitle: "Explore unique artisan collections",
    icon: <FaHouse />,
  },
  {
    title: "Thoughtful birthday gifts",
    subtitle: "Find something special for someone",
    // icon: <FaBirthdayCake />,
  },
  {
    title: "Natural skincare",
    subtitle: "Discover products for everyday wellness",
    icon: <FaGift />,
  },
];

function AIShoppingAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Scroll to latest message
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "end",
      });
    }
  }, [messages, loading, isOpen]);

  // Focus input when chat opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {
        inputRef.current?.focus();
      }, 350);

      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Escape key closes the assistant
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, []);

  // Send message to backend
  const handleSend = async (text = input) => {
    const query = text.trim();

    if (!query || loading) return;

    setMessages((prev) => [
      ...prev,
      {
        role: "user",
        content: query,
      },
    ]);

    setInput("");
    setLoading(true);

    try {
      // 🆕 GET USER/GUEST IDENTIFIERS
      // Pull these from wherever your app stores them (localStorage, context, etc.)
      const guestId = localStorage.getItem("guestId"); 
      const userId = localStorage.getItem("userId"); // Change this if you use Redux/Context for auth

      const response = await fetch(`${API_URL}/assistant`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: query,
          guestId: guestId, // ✅ Send guestId
          userId: userId,   // ✅ Send userId
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error ||
            data.message ||
            "Unable to process your shopping request."
        );
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply || "Here are some recommendations.",
          products: Array.isArray(data.products) ? data.products : [],
          count: data.count || 0,
          intent: data.intent || "product_search", // 🆕 Pass intent for styling/logic
        },
      ]);
    } catch (error) {
      console.error("Birdy AI Error:", error);

      setMessages((prev) => [
        ...prev,
        {
          role: "error",
          content: error.message || "Something went wrong. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
  };

  return (
    <>
      {/* FLOATING AI BUTTON */}

      <motion.button
        type="button"
        className={`ai-floating-button ${isOpen ? "ai-button-active" : ""}`}
        onClick={() => setIsOpen((prev) => !prev)}
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.94 }}
        aria-label={isOpen ? "Close AI assistant" : "Open AI assistant"}
      >
        <AnimatePresence mode="wait">
          {isOpen ? (
            <motion.span
              key="close"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
            >
              <FaXmark />
            </motion.span>
          ) : (
            <motion.span
              key="robot"
              initial={{ rotate: 90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: -90, opacity: 0 }}
            >
              <FaWandMagicSparkles />
            </motion.span>
          )}
        </AnimatePresence>

        {!isOpen && <span className="ai-floating-label">Ask Birdy</span>}

        {!isOpen && <span className="ai-button-pulse"></span>}
      </motion.button>

      {/* CHAT WIDGET */}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            className="ai-widget-window lexend"
            initial={{
              opacity: 0,
              y: 35,
              scale: 0.92,
            }}
            animate={{
              opacity: 1,
              y: 0,
              scale: 1,
            }}
            exit={{
              opacity: 0,
              y: 25,
              scale: 0.95,
            }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 25,
            }}
          >
            {/* HEADER */}

            <header className="ai-widget-header">
              <div className="ai-widget-brand">
                <div className="ai-widget-logo">
                  <FaRobot />
                </div>

                <div>
                  <h3>Birdy AI</h3>
                  <p>
                    <span className="ai-online-dot"></span>
                    Your personal shopping assistant
                  </p>
                </div>
              </div>

              <div className="ai-widget-actions">
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Minimize assistant"
                  title="Minimize"
                >
                  <FaMinus />
                </button>

                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close assistant"
                  title="Close"
                >
                  <FaXmark />
                </button>
              </div>
            </header>

            {/* CHAT BODY */}

            <main className="ai-widget-body">
              {messages.length === 0 ? (
                <motion.div
                  className="ai-widget-welcome"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                >
                  <div className="ai-welcome-animation">
                    <div className="ai-welcome-glow"></div>
                    <FaWandMagicSparkles />
                  </div>

                  <h2>
                    Hi! How can I
                    <br />
                    help you today?
                  </h2>

                  <p className="ai-welcome-description">
                    Discover something special with Native91. Tell me what
                    you're looking for!
                  </p>

                  <div className="ai-featured-prompt">
                    <div className="ai-featured-icon">
                      <FaArrowUp />
                    </div>

                    <div>
                      <h4>Help me find what I need</h4>
                      <p>
                        Tell me what you're trying to find and I'll help you
                        discover the right products.
                      </p>
                    </div>
                  </div>

                  <div className="ai-suggestion-list">
                    {suggestedPrompts.map((prompt, index) => (
                      <motion.button
                        type="button"
                        key={prompt.title}
                        className="ai-suggestion-item"
                        onClick={() => handleSend(prompt.title)}
                        disabled={loading}
                        whileHover={{ x: 4 }}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{
                          delay: index * 0.08,
                        }}
                      >
                        <span className="ai-suggestion-text">
                          <strong>{prompt.title}</strong>
                          <small>{prompt.subtitle}</small>
                        </span>

                        <span className="ai-suggestion-arrow">
                          <FaArrowUp />
                        </span>
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              ) : (
                <div className="ai-widget-messages">
                  {messages.map((message, index) => (
                    <motion.div
                      key={index}
                      className={`ai-chat-message ${message.role}-message`}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25 }}
                    >
                      {message.role === "user" && (
                        <div className="ai-user-bubble">{message.content}</div>
                      )}

                      {message.role === "assistant" && (
                        <div className="ai-assistant-bubble">
                          <div className="ai-assistant-avatar">
                            <FaWandMagicSparkles />
                          </div>

                          <div className="ai-assistant-content">
                            {/* 
                              Note: If the backend sends bullet points (like for cart/orders),
                              you might want to render them with whitespace pre-wrap.
                              The CSS class "ai-assistant-response" should handle this.
                            */}
                            <div className="ai-assistant-response" style={{ whiteSpace: "pre-wrap" }}>
                              {message.content}
                            </div>

                            {message.count > 0 && message.intent === "product_search" && (
                              <p className="ai-product-count">
                                Found {message.count} relevant products
                              </p>
                            )}

                            {message.products?.length > 0 && (
                              <div className="ai-product-grid">
                                {message.products.map((product, i) => (
                                  <ProductCard
                                    key={product.id || i}
                                    product={product}
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )}

                      {message.role === "error" && (
                        <div className="ai-error-message">
                          {message.content}
                        </div>
                      )}
                    </motion.div>
                  ))}

                  {loading && (
                    <div className="ai-typing">
                      <span></span>
                      <span></span>
                      <span></span>
                      <small> Birdy is thinking...</small>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>
              )}
            </main>

            {/* INPUT AREA */}

            <footer className="ai-widget-footer">
              <form
                className="ai-widget-input"
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSend();
                }}
              >
                <input
                  ref={inputRef}
                  type="text"
                  placeholder="Ask anything about Native91..."
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  disabled={loading}
                  autoComplete="off"
                />

                <button
                  type="submit"
                  disabled={!input.trim() || loading}
                  aria-label="Send message"
                >
                  <FaArrowUp />
                </button>
              </form>

              <p className="ai-widget-disclaimer">
                AI can make mistakes. Double-check product details.
              </p>
            </footer>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default AIShoppingAssistant;
