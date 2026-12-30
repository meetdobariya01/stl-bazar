

import React from "react";
import { Carousel, Container } from "react-bootstrap";
import { NavLink } from "react-router-dom";
import "./banner.css";

const slides = [
  {
    subtitle: "Kundan and fine jewellery",
    title: (
      <>
        Neepa Hiren Jewels
        {/* <br /> */}
        
      </>
    ),
    description:
      "Heirloom kundan set with ruby, emerald and polki, strung on seed pearls and green beads. Made to be worn.",
    button: "Explore Collection",
    link: "/company/NEEPA%20HIREN%20JEWELS",
    image: "./images/banner-1.webp",
  },
  {
    subtitle: "Timeless Indian craftsmanship",
    title: (
      <>
        Rug Your Floor
        {/* <br /> */}
        
      </>
    ),
    description:
      "Hand-knotted wool rugs where lotus and peony climb a deep orchid ground. A painted garden for the floor.",
    button: "View Collection",
    link: "/company/Rug%20Your%20Floors",
    image: "/images/banner-5.webp",
  },
  {
    subtitle: "Elegance redefined",
    title: <>Moomal Mahal</>,
    description:
      "Patchwork bedcovers of appliqué, mirror-work and kantha stitch. Every square carries a different story.",
    button: "Shop Now",
    link: "/company/Moomal%20Mahal",
    image: "./images/banner-3.webp",
  },
  {
    subtitle: "Crafted with patience and passion",
    title: (
      <>
        Art by Heart
        {/* <br /> */}
        
      </>
    ),
    description:
      "Thousands of threads wound by hand around fine nails, until a savannah sunset appears on the wall.",
    button: "Explore Designs",
    link: "/company/Art%20By%20Heart",
    image: "./images/banner-4.webp",
  },
  {
    subtitle: "Designed to be cherished",
    title: <>Koraluxury</>,
    description:
      "Floral motifs set by hand into stone, one petal at a time. Intricate detail, lasting beauty.",
    button: "Discover More",
    link: "/company/Koraluxury",
    image: "./images/banner-2.webp",
  },
];

const JewelleryCarousel = () => {
  return (
    <section className="jewellery-hero">
      <Carousel
        fade
        interval={5000}
        pause={false}
        indicators={true}
        controls={true}
        wrap={true}
      >
        {slides.map((slide, index) => (
          <Carousel.Item key={index}>
            <div
              className="jewellery-slide"
              style={{
                backgroundImage: `url(${slide.image})`,
              }}
            >
              <div className="jewellery-overlay"></div>

              <Container className="jewellery-container">
                <div className="jewellery-content">
                  <div className="jewellery-subtitle">
                    <span></span>
                    {slide.subtitle}
                  </div>

                  <h1>{slide.title}</h1>

                  <p>{slide.description}</p>

                  <div className="jewellery-buttons">
                    <NavLink to={slide.link} className="jewellery-btn">
                      Explore Collection
                    </NavLink>

                    {/* <a href="#about" className="jewellery-link">
                      {slide.link}
                    </a> */}
                  </div>
                </div>
              </Container>
            </div>
          </Carousel.Item>
        ))}
      </Carousel>
    </section>
  );
};

export default JewelleryCarousel;

