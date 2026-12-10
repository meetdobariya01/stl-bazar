import React, { useState, useRef, useEffect } from "react";
import "./AIShoppingAssistant.css";
import ProductCard from "./ProductCard.js";

const API_URL =
  process.env.REACT_APP_API_URL|| "http://localhost:5000";

const suggestedPrompts = [
  "Find an eco-friendly gift under ₹1,000",
  "Show me handmade home decor",
  "Suggest a thoughtful birthday gift",
  "Find natural skincare products",
];

function AIShoppingAssistant() {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const messagesEndRef = useRef(null);

  // Automatically scroll to the latest conversation.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, loading]);
// Replace your current handleSend function with this:
  const handleSend = async (text = input) => {
    const query = text.trim();
    if (!query || loading) return;

    setMessages((prev) => [...prev, { role: "user", content: query }]);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/assistant`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: query }), 
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || data.message || "Unable to process your shopping request.");
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: data.reply,
          products: data.products || [], // ✅ Actually pass the products!
          count: data.count || 0,        // ✅ Actually pass the count!
        },
      ]);

    } catch (error) {
      console.error("AI Shopping Frontend Error:", error);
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

//   const handleSend = async (text = input) => {
//     const query = text.trim();

//     if (!query || loading) return;

//     setMessages((prev) => [...prev, { role: "user", content: query }]);
//     setInput("");
//     setLoading(true);

//     try {
//       // Make sure this URL matches where your Express app is running (9000)
//       const response = await fetch(`${API_URL}/assistant`, {
//         method: "POST",
//         headers: {
//           "Content-Type": "application/json",
//         },
//         body: JSON.stringify({
//           message: query, // ✅ FIX: Changed "query" to "message"
//         }),
//       });

//       const data = await response.json();

//       if (!response.ok || !data.success) {
//         throw new Error(data.message || data.error || "Unable to process your shopping request.");
//       }

//       setMessages((prev) => [
//         ...prev,
//         {
//           role: "assistant",
//           content: data.reply, // ✅ FIX: Backend sends "reply", not "message"
//           products: [], // This specific route returns text, not product objects
//           count: 0,
//         },
//       ]);

//     } catch (error) {
//       console.error("AI Shopping Frontend Error:", error);
//       setMessages((prev) => [
//         ...prev,
//         {
//           role: "error",
//           content: error.message || "Something went wrong. Please try again.",
//         },
//       ]);
//     } finally {
//       setLoading(false);
//     }
//   };


  return (
    <div className="ai-assistant">

      {/* Header */}
      <header className="ai-header">

        <div className="ai-brand">
          <span className="ai-logo">N</span>

          <div>
            <h2>Native91 AI</h2>
            <p>Your personal shopping assistant</p>
          </div>
        </div>

        <span className="ai-status">
          <span className="status-dot"></span>
          AI Assistant
        </span>

      </header>

      {/* Chat Area */}
      <main className="ai-chat-container">

        {messages.length === 0 ? (

          <div className="ai-welcome">

            <div className="welcome-icon">✦</div>

            <h1>What are you looking for today?</h1>

            <p>
              Tell me what you need, and I'll help you discover
              the right products from Native91.
            </p>

            <div className="suggested-prompts">

              {suggestedPrompts.map((prompt, index) => (

                <button
                  key={index}
                  onClick={() => handleSend(prompt)}
                  disabled={loading}
                >
                  {prompt}
                </button>

              ))}

            </div>

          </div>

        ) : (

          <div className="ai-messages">

            {messages.map((message, index) => (

              <div
                key={index}
                className={`chat-message ${message.role}-message`}
              >

                {/* Customer Message */}
                {message.role === "user" && (
                  <div className="user-message">
                    {message.content}
                  </div>
                )}

                {/* AI Response */}
                {message.role === "assistant" && (

                  <div className="assistant-message">

                    <div className="assistant-response">
                      {message.content}
                    </div>

                    {message.count > 0 && (
                      <p className="product-result-count">
                        Found {message.count} relevant products
                      </p>
                    )}

                    {message.products.length > 0 ? (

                      <div className="product-grid">

                        {message.products.map((product) => (

                          <ProductCard
                            key={product.id}
                            product={product}
                          />

                        ))}

                      </div>

                    ) : (

                      <div className="no-products">
                        I couldn't find matching products.
                        Try changing your requirements or budget.
                      </div>

                    )}

                  </div>

                )}

                {/* Error Message */}
                {message.role === "error" && (

                  <div className="ai-error">
                    {message.content}
                  </div>

                )}

              </div>

            ))}

            {/* Loading Indicator */}
            {loading && (

              <div className="ai-loading">

                <span className="ai-loading-dot"></span>

                <span>
                  Understanding your request and finding products...
                </span>

              </div>

            )}

            <div ref={messagesEndRef} />

          </div>

        )}

      </main>

      {/* Input Area */}
      <div className="ai-input-container">

        <div className="ai-input-box">

          <input
            type="text"
            placeholder="Ask me anything about products..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            disabled={loading}
          />

          <button
            className="send-button"
            onClick={() => handleSend()}
            disabled={!input.trim() || loading}
          >
            ↑
          </button>

        </div>

        <p className="ai-disclaimer">
          AI recommendations are based on Native91's product catalogue.
        </p>

      </div>

    </div>
  );
}

export default AIShoppingAssistant;