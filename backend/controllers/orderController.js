// controllers/orderController.js
import orderModel from '../models/orderModel.js';
import userModel from '../models/userModel.js';
import cafeteriaModel from '../models/cafeteriaModel.js';
import mongoose from 'mongoose';
import transporter from '../config/nodemailer.js';

// Utilidad para traducir roles
const translateRole = (role) => {
  switch (role) {
    case 'student': return 'Estudiante';
    case 'professor': return 'Profesor';
    case 'admin_worker': return 'Personal Administrativo';
    default: return 'Usuario';
  }
};

// Crear una orden
export const createOrder = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const newOrder = new orderModel(req.body);
    const savedOrder = await newOrder.save({ session });

    const populatedOrder = await orderModel.findById(savedOrder._id)
      .populate('user_id', 'full_name email role')
      .populate('cafeteria_id', 'email name')
      .populate('items.food_id', 'name price')
      .lean();

    if (!populatedOrder) {
      await session.abortTransaction();
      return res.status(404).json({ success: false, message: 'Orden no encontrada después de guardar.' });
    }

    await session.commitTransaction();

    // Enviar correo a la cafetería
    const itemsHtml = populatedOrder.items.map(item => {
      return `<li><strong>${item.food_id?.name || 'Producto eliminado'}</strong> - ${item.quantity} unidad(es) - C$${item.price?.toFixed(2) || '0.00'}</li>`;
    }).join('');

    const clientName = populatedOrder.user_id.full_name;
    const clientRole = translateRole(populatedOrder.user_id.role);

    const mailOptions = {
      from: `"FASTY Pedidos" <${process.env.EMAIL_FROM}>`,
      to: populatedOrder.cafeteria_id.email,
      subject: `Nuevo pedido recibido #${populatedOrder.confirmation_code}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px;">
          <h2 style="color: #3498db;">¡Nuevo pedido recibido!</h2>
          <p><strong>Cliente:</strong> ${clientName} (${clientRole})</p>
          <p><strong>Email del cliente:</strong> ${populatedOrder.user_id.email}</p>
          <p><strong>Código de pedido:</strong> ${populatedOrder.confirmation_code}</p>
          <p><strong>Total:</strong> C$${populatedOrder.total_amount.toFixed(2)}</p>
          <h4>Productos pedidos:</h4>
          <ul>${itemsHtml}</ul>
          <p>Por favor prepara el pedido con antelación.</p>
          <div style="margin-top: 15px; font-size: 12px; color: #777;">
            <em>Este es un correo automático enviado por FASTY</em>
          </div>
        </div>`
    };

    await transporter.sendMail(mailOptions);

    res.status(201).json({
      success: true,
      message: 'Orden creada exitosamente',
      data: populatedOrder
    });

  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({ success: false, message: 'Error al crear orden', error: error.message });
  } finally {
    session.endSession();
  }
};

// Actualizar estado de orden (incluye notificación por cancelación)
export const updateOrderStatus = async (req, res) => {
  const { orderId } = req.params;
  const { status } = req.body;

  try {
    const order = await orderModel.findById(orderId)
      .populate('user_id', 'full_name email')
      .populate('items.food_id', 'name price');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Orden no encontrada' });
    }

    order.status = status;
    await order.save();

    if (status === 'cancelled') {
      const itemsHtml = order.items.map(item => {
        return `<li><strong>${item.food_id?.name || 'Producto eliminado'}</strong> - ${item.quantity} unidad(es) - C$${item.price?.toFixed(2) || '0.00'}</li>`;
      }).join('');

      const cancelMail = {
        from: `"FASTY Pedidos" <${process.env.EMAIL_FROM}>`,
        to: order.user_id.email,
        subject: `Tu pedido #${order.confirmation_code} ha sido cancelado`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px;">
            <h2 style="color: #e74c3c;">Pedido Cancelado</h2>
            <p>Hola ${order.user_id.full_name},</p>
            <p>Lamentamos informarte que tu pedido <strong>#${order.confirmation_code}</strong> ha sido cancelado.</p>
            <h4>Resumen del pedido:</h4>
            <ul>${itemsHtml}</ul>
            <p><strong>Total:</strong> C$${order.total_amount.toFixed(2)}</p>
            <p>Gracias por utilizar FASTY.</p>
          </div>`
      };

      await transporter.sendMail(cancelMail);
    }

    res.status(200).json({ success: true, message: 'Estado de orden actualizado', data: order });

  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al actualizar el estado', error: error.message });
  }
};
