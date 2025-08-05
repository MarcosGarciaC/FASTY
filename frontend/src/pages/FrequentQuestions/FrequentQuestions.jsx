import React from 'react';
import './FrequentQuestions.css';

const FrequentQuestions = () => {
  return (
    <div className="faq-container">
      <div className="faq-content">
        <h1 className="faq-title">Preguntas más Frecuentes</h1>
        
        <div className="faq-list">
          {/* Question 1 */}
          <div className="faq-item">
            <h2 className="faq-question">¿Qué significa hacer una pre-orden?</h2>
            <p className="faq-answer">
              Hacer una pre-orden significa realizar tu pedido de comida o bebida con anticipación desde la página web. Así, cuando llegues al cafetín, tu pedido ya estará listo para retirarlo sin necesidad de que pierdas tiempo haciendo filas.
            </p>
          </div>

          {/* Question 2 */}
          <div className="faq-item">
            <h2 className="faq-question">¿Cuándo recibiré mi pedido si hago la pre-orden?</h2>
            <p className="faq-answer">
              Tienes la libertad de definir la hora de recogida al momento de hacer la pre-orden. Tu pedido estará listo en el horario que indiques, para que solo llegues y lo retires.
            </p>
          </div>

          {/* Question 3 */}
          <div className="faq-item">
            <h2 className="faq-question">¿Debo pagar el total al momento de la pre-orden?</h2>
            <p className="faq-answer">
              No, actualmente el pago se realiza en efectivo al momento de retirar tu pedido en el cafetín. Estamos trabajando para habilitar pagos en línea de forma segura muy pronto.
            </p>
          </div>

          {/* Question 4 */}
          <div className="faq-item">
            <h2 className="faq-question">¿Puedo pagar en línea en la página?</h2>
            <p className="faq-answer">
              Por el momento, solo se pueden realizar pagos en efectivo al retirar en el local. Sin embargo, estamos trabajando activamente para implementar esta función en nuestra página.
            </p>
          </div>

          {/* Question 5 */}
          <div className="faq-item">
            <h2 className="faq-question">¿Puedo cancelar o modificar mi pre-orden?</h2>
            <p className="faq-answer">
              Sólo puedes cancelar tu pre-orden hasta 5 minutos después de hacer el pedido. Si ya pasó ese tiempo, es posible que tu pedido ya esté en preparación.
            </p>
          </div>

          {/* Question 6 */}
          <div className="faq-item">
            <h2 className="faq-question">¿Qué pasa si no puedo retirar mi pedido a tiempo?</h2>
            <p className="faq-answer">
              Si no puedes llegar a la hora indicada, puedes retirarlo más tarde, aunque la comida se mantendrá solo 30 minutos después de la hora programada.
            </p>
          </div>

          {/* Question 7 */}
          <div className="faq-item">
            <h2 className="faq-question">¿Cómo sé que mi pedido está listo para recogerlo?</h2>
            <p className="faq-answer">
              Recibirás una notificación por correo electrónico en cuanto tu pedido esté listo para ser retirado. Además, puedes revisar el estado de tu orden en la sección “Mis Órdenes” de la webapp. Cuando llegues al cafetín, solo debes mostrar tu comprobante de pedido y podrás retirarlo sin hacer fila.
            </p>
          </div>

          {/* Question 8 */}
          <div className="faq-item">
            <h2 className="faq-question">¿Cuál es el mínimo de tiempo que debo dar para retirar mi pedido?</h2>
            <p className="faq-answer">
              El tiempo mínimo de anticipación para retirar tu pedido es generalmente de 15 minutos. Sin embargo, ciertas comidas requieren más tiempo de preparación, según lo indique el cafetín. Cuando realices tu pre-orden en la página, automáticamente aparecerá el tiempo mínimo que debes dar para que tu pedido esté listo sin demoras.
            </p>
          </div>

          {/* Question 9 */}
          <div className="faq-item">
            <h2 className="faq-question">¿Qué pasa si no retiro más de 3 órdenes?</h2>
            <p className="faq-answer">
              Si no retiras más de 3 órdenes, esto representa una pérdida para el cafetín y afecta la confianza entre ambas partes. En este caso, tu usuario aparecerá con una alerta para el local, y el cafetín podrá decidir si cancela tu pedido. Si tu pedido es cancelado, recibirás un correo electrónico notificando que el cafetín decidió no realizarlo por el riesgo de no retiro.
            </p>
          </div>
        </div>

        {/* Contact Section */}
        <div className="contact-section">
          <h2 className="contact-title">Contáctanos</h2>
          <p className="contact-info">
            Si tienes alguna otra pregunta o necesitas asistencia, no dudes en contactarnos:
          </p>
          <p className="contact-detail">
            <span className="contact-label">Correo Electrónico:</span>
            <a href="mailto:fastywebadmon@gmail.com" className="contact-link">fastywebadmon@gmail.com</a>
          </p>
          <p className="contact-detail">
            <span className="contact-label">Teléfono:</span>
            <a href="tel:+50576739083" className="contact-link">+505 7673 9083</a>
          </p>
        </div>
      </div>
    </div>
  );
};

export default FrequentQuestions;