
import React from "react";
import "./reletedproduct.css";

const products = [
  {
    id: 1,
    brand: "Nuravia",
    name: "Chilli Guava",
    price: "₹200",
    image:
      "https://images.unsplash.com/photo-1603909223429-69bb7101f420?w=600&auto=format&fit=crop",
  },
  {
    id: 2,
    brand: "Aznagora Living",
    name: "Iced Café Latte Soy Wax Candle",
    price: "₹899",
    image:
      "https://images.unsplash.com/photo-1603006905003-be475563bc59?w=600&auto=format&fit=crop",
  },
  {
    id: 3,
    brand: "Art By Heart",
    name: "Evil Eye Clock",
    price: "₹3,000",
    image:
      "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?w=600&auto=format&fit=crop",
  },
  {
    id: 4,
    brand: "Rug Your Floors",
    name: "Rainbow Amoeba",
    price: "₹15,000",
    image:
      "https://images.unsplash.com/photo-1600166898405-da9535204843?w=600&auto=format&fit=crop",
  },
  {
    id: 5,
    brand: "Koraluxury",
    name: "The Low Span",
    price: "₹7,000",
    image:
      "https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?w=600&auto=format&fit=crop",
  },
  {
    id: 6,
    brand: "The Home Studio",
    name: "Modern Home Decor",
    price: "₹4,500",
    image:
      "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=600&auto=format&fit=crop",
  },
];

const ReletedProduct = () => {
  return (
    <section className="featured-products-section container">
      <div className="container-fluid px-3 px-lg-4">
        <h2 className="featured-products-heading funnel-sans container mb-4">
          Related Products
        </h2>

        <div className="featured-products-grid">
          {products.map((product, index) => (
            <div
              className="featured-product-card"
              key={product.id}
              style={{ "--card-index": index }}
            >
              {/* Product Image */}
              <div className="featured-product-image">
                <img
                  src={product.image}
                  alt={product.name}
                  loading="lazy"
                />

                <div className="product-image-overlay"></div>
              </div>

              {/* Product Details */}
              <div className="featured-product-details">
                <p className="featured-product-brand">
                  {product.brand}
                </p>

                <h5 className="featured-product-name">
                  {product.name}
                </h5>

                <p className="featured-product-price">
                  {product.price}
                </p>
              </div>

              {/* Explore Button */}
              <button
                className="featured-product-button"
                onClick={() => console.log("Explore:", product.name)}
              >
                Explore Product
              </button>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
};

export default ReletedProduct;
