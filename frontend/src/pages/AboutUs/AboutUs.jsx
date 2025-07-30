import React from 'react';
import { Link } from 'react-router-dom';
import './AboutUs.css';

const AboutUs = () => {
  return (
    <div className="about-us">
      <div className="container">
        {/* Header */}
        <header className="header">
          <h1>Acerca de FASTY</h1>
          <p>Tu solución rápida para preordenar en cafetines de la UNI en Nicaragua</p>
        </header>

        {/* Description */}
        <section className="section">
          <h2>¿Qué es FASTY?</h2>
          <p>
            FASTY es una plataforma diseñada para proveer un sistema de preordenes en los cafetines de la Universidad Nacional de Ingeniería (UNI) en Nicaragua. Nos enfocamos en facilitar la vida de estudiantes, maestros y personal administrativo, ofreciendo una manera eficiente y práctica de ordenar alimentos y bebidas sin esperas innecesarias. Con FASTY, puedes planificar tu pedido y recogerlo rápidamente, adaptándonos al ritmo dinámico del entorno universitario.
          </p>
        </section>

        {/* Mission */}
        <section className="section">
          <h2>Misión</h2>
          <p>
            Facilitar el acceso rápido y confiable a productos comestibles a través de un sistema de preorden, pensado especialmente para las necesidades de los estudiantes universitarios. Nos comprometemos a brindar una experiencia transparente, puntual y segura.
          </p>
        </section>

        {/* Vision */}
        <section className="section">
          <h2>Visión</h2>
          <p>
            Ser la plataforma de preorden preferida por los estudiantes universitarios en Managua, reconocida por su honestidad y eficiencia.
          </p>
        </section>

        {/* Values */}
        <section className="section">
          <h2>Valores</h2>
          <div className="values-grid">
            {[
              {
                title: 'Honestidad',
                description: 'Actuamos con integridad en cada paso del proceso, asegurando que nuestros clientes reciban lo que solicitan.',
              },
              {
                title: 'Eficiencia',
                description: 'Optimizamos nuestros procesos para garantizar entregas puntuales y una experiencia fluida para el usuario.',
              },
              {
                title: 'Responsabilidad',
                description: 'Asumimos con seriedad cada pedido, entendiendo la importancia del tiempo y las expectativas de nuestros clientes.',
              },
              {
                title: 'Empatía',
                description: 'Entendemos las necesidades del entorno estudiantil, por lo que buscamos soluciones accesibles, prácticas y adaptadas a su realidad.',
              },
              {
                title: 'Compromiso',
                description: 'Trabajamos constantemente para mejorar nuestros servicios.',
              },
            ].map((value, index) => (
              <div key={index} className="value-card">
                <h3>{value.title}</h3>
                <p>{value.description}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Call to Action */}
        <section className="cta">
          <h2>¡Únete a la experiencia FASTY!</h2>
          <Link to="/" className="cta-button">
            Explora nuestros servicios
          </Link>
        </section>
      </div>
    </div>
  );
};

export default AboutUs;