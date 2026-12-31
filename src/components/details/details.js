import React, { useEffect } from "react";
import { Container, Row, Col } from "react-bootstrap";
import { FaGem, FaMapMarkedAlt, FaHandsHelping, FaUsers } from "react-icons/fa";
import AOS from "aos";
import "aos/dist/aos.css";
import "./details.css";

const stats = [
  {
    icon: <FaGem />,
    number: "150+",
    title: "Curated Brands",
  },
  {
    icon: <FaMapMarkedAlt />,
    number: "20+",
    title: "Indian States",
    subtitle: "Represented",
  },
  {
    icon: <FaHandsHelping />,
    number: "1000+",
    title: "Products with",
    subtitle: "Purpose",
  },
  {
    icon: <FaUsers />,
    number: "∞",
    title: "Stories",
    subtitle: "and Counting",
  },
];

const StatsSection = () => {
  useEffect(() => {
    AOS.init({
      duration: 1000,
      once: true,
    });
  }, []);

  return (
    <section className="brand-stats-section py-5 lexend">
      <Container>
        <Row className="g-4">
          {stats.map((item, index) => (
            <Col
              lg={3}
              md={6}
              xs={6}
              key={index}
              data-aos="fade-up"
              data-aos-delay={index * 150}
            >
              <div
                className={`brand-stat-card ${
                  index !== stats.length - 1 ? "stat-border" : ""
                }`}
              >
                <div className="brand-stat-icon">{item.icon}</div>

                <h2>{item.number}</h2>

                <p>
                  {item.title}
                  {item.subtitle && (
                    <>
                      <br />
                      {item.subtitle}
                    </>
                  )}
                </p>
              </div>
            </Col>
          ))}
        </Row>
      </Container>
    </section>
  );
};

export default StatsSection;
