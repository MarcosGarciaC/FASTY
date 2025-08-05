import React from 'react';
import './TemsOfService.css';

const TermsOfService = () => {
  return (
    <div className="terms-container">
      <header className="terms-header">
        <h1>Términos y Condiciones de Uso</h1>
        <p className="update-date">Última actualización: 03/08/2025</p>
      </header>

      <div className="terms-content">
        <section className="welcome-section">
          <p>Bienvenido(a) a FASTY. Al acceder y utilizar nuestra plataforma de pedidos en línea, usted acepta cumplir con los presentes Términos y Condiciones de Uso.</p>
        </section>

        <div className="terms-sections">
          <section className="term-section">
            <h2>1. Objeto del Servicio</h2>
            <p>FASTY es una plataforma digital que permite a los usuarios realizar pedidos en modalidad de pre-orden en los establecimientos afiliados, de manera que puedan recoger sus productos en el horario indicado.</p>
            <p>FASTY actúa como intermediario tecnológico entre el usuario y el establecimiento, sin ser responsable directo de la preparación, calidad o entrega de los productos.</p>
          </section>

          <section className="term-section">
            <h2>2. Registro de Usuario</h2>
            <ul>
              <li>Para realizar pedidos, el usuario debe crear una cuenta proporcionando datos verídicos y completos.</li>
              <li>El usuario es responsable de mantener la confidencialidad de sus credenciales de acceso y de todas las actividades que se realicen en su cuenta.</li>
              <li>FASTY podrá suspender cuentas que presenten uso indebido, fraude o incumplimiento de estas condiciones.</li>
            </ul>
          </section>

          <section className="term-section">
            <h2>3. Proceso de Pedido y Recogida</h2>
            <ul>
              <li>El usuario puede pre-ordenar productos indicando el horario de recogida que le sea conveniente, sujeto a disponibilidad del establecimiento.</li>
              <li>El pedido debe realizarse con al menos 15 minutos de antelación para garantizar su preparación.</li>
              <li>Una vez confirmada la pre-orden, el usuario se compromete a retirar el pedido en el horario acordado.</li>
              <li>En caso de no retirar más de tres pedidos consecutivos, FASTY podrá alertar al establecimiento, quien tendrá la facultad de cancelar futuros pedidos.</li>
            </ul>
          </section>

          <section className="term-section">
            <h2>4. Pagos</h2>
            <ul>
              <li>Los pagos se realizarán al recibir el pedido en el local.</li>
              <li>FASTY no se hace responsable por diferencias en precios o promociones establecidas directamente por los establecimientos.</li>
            </ul>
          </section>

          <section className="term-section">
            <h2>5. Política de Cancelaciones</h2>
            <ul>
              <li>Las cancelaciones de pedidos deben realizarse antes de que el establecimiento inicie la preparación del mismo.</li>
              <li>FASTY y los establecimientos se reservan el derecho de cancelar pedidos por causas justificadas, notificando al usuario.</li>
            </ul>
          </section>

          <section className="term-section">
            <h2>6. Propiedad Intelectual</h2>
            <p>Todos los contenidos, marcas y elementos gráficos de la plataforma FASTY son propiedad de sus respectivos titulares.</p>
            <p>Queda prohibida la reproducción, distribución o uso no autorizado de cualquier contenido de la plataforma.</p>
          </section>

          <section className="term-section">
            <h2>7. Desarrollo y Actualizaciones del Servicio</h2>
            <p>En FASTY trabajamos constantemente en el desarrollo y mejora de nuestros servicios, buscando ofrecer la mejor experiencia posible a los usuarios.</p>
            <p>Cualquier nueva funcionalidad, cambio relevante o actualización será notificada a los usuarios a través de la plataforma o por los medios de contacto registrados.</p>
          </section>

          <section className="term-section">
            <h2>8. Limitación de Responsabilidad</h2>
            <p>FASTY no se responsabiliza por:</p>
            <ul>
              <li>Retrasos, calidad o errores en los pedidos preparados por los establecimientos.</li>
              <li>Daños derivados del uso indebido de la plataforma.</li>
              <li>Fallas técnicas, interrupciones del servicio o accesos no autorizados ajenos a nuestro control.</li>
            </ul>
          </section>

          <section className="term-section">
            <h2>9. Modificación de los Términos</h2>
            <p>FASTY podrá actualizar estas Condiciones de Uso en cualquier momento. Los cambios serán efectivos desde su publicación en la plataforma.</p>
            <p>El uso continuado del servicio implica la aceptación de las modificaciones.</p>
          </section>

          <section className="term-section">
            <h2>10. Contacto</h2>
            <p>Para consultas o soporte sobre estas Condiciones de Uso, puede escribirnos a: <a href="mailto:fastywebadmon@gmail.com">fastywebadmon@gmail.com</a></p>
          </section>
        </div>
      </div>
    </div>
  );
};

export default TermsOfService;