import mongoose from 'mongoose';
import orderModel from '../models/orderModel.js';
import userModel from '../models/userModel.js';
import cafeteriaModel from '../models/cafetinModel.js';
import foodModel from '../models/foodModel.js';
import nodemailer from 'nodemailer';

// Configuración de Nodemailer
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

// Helper: Obtener nombre legible del rol
const getRoleDisplayName = (role) => {
  const roleMap = {
    student: 'Estudiante',
    professor: 'Profesor',
    admin_worker: 'Personal Administrativo',
    cafeteria_employee: 'Empleado de Cafetería',
    cafeteria_owner: 'Dueño de Cafetería'
  };
  return roleMap[role] || 'Usuario';
};

// Configuración para enviar correo de confirmación de orden
const sendOrderConfirmationEmail = async (order, cafeteriaId) => {
  // Obtener la cafetería
  const cafeteria = await cafeteriaModel.findById(cafeteriaId);
  if (!cafeteria) {
    throw new Error('Cafeteria not found');
  }

  // Obtener el email del propietario de la cafetería
  const owner = await userModel.findById(cafeteria.owner_id);
  if (!owner || !owner.email) {
    throw new Error('Cafeteria owner email not found');
  }
  const cafeteriaEmail = owner.email;

  // Obtener los detalles de los ítems con populate
  const populatedOrder = await orderModel.findById(order._id)
    .populate('items.food_id', 'name price');

  // Formatear los ítems para el correo
  const itemsHtml = populatedOrder.items.map(item => `
    <li>
      <strong>Ítem:</strong> ${item.food_id.name}<br>
      <strong>Cantidad:</strong> ${item.quantity}<br>
      <strong>Precio unitario:</strong> $${item.price.toFixed(2)}<br>
      <strong>Instrucciones especiales:</strong> ${item.special_instructions || 'Ninguna'}
    </li>
  `).join('');

  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS
    }
  });

  // Correo para la cafetería
  const cafeteriaMailOptions = {
  from: '"FASTY" <no-reply@fasty.com>',
  to: cafeteriaEmail,
  subject: 'Nueva orden recibida',
  html: `
    <div style="font-family: Arial, sans-serif; color: #333; padding: 10px;">
      <h2 style="color: #007bff;">📦 Nueva orden para ${cafeteria.name}</h2>
      <p><strong>Cliente:</strong> ${user.full_name}</p>
      <p><strong>Rol:</strong> ${getRoleDisplayName(user.role)}</p>

      <h3 style="margin-top: 20px;">🧾 Detalles de la orden</h3>
      <ul>
        <li><strong>Código de confirmación:</strong> ${order.confirmation_code}</li>
        <li><strong>Total:</strong> $${order.total_amount.toFixed(2)}</li>
        <li><strong>Hora de recogida:</strong> ${new Date(order.pickup_time).toLocaleString()}</li>
        <li><strong>Método de pago:</strong> ${order.payment_method}</li>
      </ul>

      <h3 style="margin-top: 20px;">🍽️ Ítems de la orden</h3>
      <ul>
        ${itemsHtml}
      </ul>

      <p style="margin-top: 20px;">Por favor, prepara el pedido para la hora indicada. Gracias por usar <strong>FASTY</strong>.</p>
    </div>
  `
};

  // Enviar correo a la cafetería
  await transporter.sendMail(cafeteriaMailOptions);
};

// Crear nueva orden
export const createOrder = async (req, res) => {
  try {
    const items = req.body.items;

    // Validar disponibilidad antes de crear la orden
    for (const item of items) {
      const food = await foodModel.findById(item.food_id);
      if (!food || !food.is_available) {
        return res.status(400).json({ success: false, message: `El producto no está disponible.` });
      }
      if (food.daily_quantity < item.quantity) {
        return res.status(400).json({
          success: false,
          message: `No hay suficiente cantidad de ${food.name}. Disponible: ${food.daily_quantity}, Solicitado: ${item.quantity}`
        });
      }
    }

    // Crear la orden
    const order = new orderModel({
      user_id: req.body.user_id,
      cafeteria_id: req.body.cafeteria_id,
      items,
      total_amount: req.body.total_amount,
      pickup_time: req.body.pickup_time,
      payment_method: req.body.payment_method,
      confirmation_code: req.body.confirmation_code,
      rating: req.body.rating,
      feedback: req.body.feedback
    });

    await order.save();

    // Descontar cantidades del inventario
    for (const item of items) {
      await foodModel.findByIdAndUpdate(
        item.food_id,
        { $inc: { daily_quantity: -item.quantity } }
      );
    }

    await sendOrderConfirmationEmail(order, req.body.cafeteria_id);

    res.json({ success: true, message: "Orden creada correctamente", data: order });
  } catch (error) {
    console.error(error);
    res.status(500).json({ success: false, message: "Error al crear la orden" });
  }
};


// Obtener todas las órdenes de una cafetería
export const getOrdersByCafeteria = async (req, res) => {
  try {
    const { cafeteria_id } = req.params;
    const { status } = req.query;

    // Validar ObjectId
    if (!mongoose.Types.ObjectId.isValid(cafeteria_id)) {
      return res.status(400).json({ 
        success: false, 
        message: "ID de cafetería inválido" 
      });
    }

    // Construir query
    const query = { cafeteria_id };
    if (status && ['pending', 'completed', 'cancelled', 'preparing', 'ready'].includes(status)) {
      query.status = status;
    }

    // Obtener órdenes con población profunda
    const orders = await orderModel.find(query)
      .populate({
        path: 'user_id',
        select: 'full_name email role phone profile_image',
        model: userModel
      })
      .populate('cafeteria_id', 'name location')
      .populate('items.food_id', 'name price')
      .sort({ created_at: -1 })
      .lean();

    // Procesar resultados
    const processedOrders = orders.map(order => ({
      ...order,
      user_data: order.user_id ? {
        ...order.user_id,
        role_display: getRoleDisplayName(order.user_id.role)
      } : {
        _id: order.user_id,
        full_name: 'Usuario no disponible',
        role: 'unknown',
        role_display: 'No disponible'
      },
      items: order.items.map(item => ({
        ...item,
        total: item.quantity * (item.food_id?.price || 0)
      }))
    }));

    res.json({
      success: true,
      count: processedOrders.length,
      data: processedOrders
    });

  } catch (error) {
    console.error('Error en getOrdersByCafeteria:', error);
    res.status(500).json({
      success: false,
      message: "Error al obtener órdenes",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Obtener detalles de una orden específica
export const getOrderDetails = async (req, res) => {
  try {
    const { order_id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(order_id)) {
      return res.status(400).json({ 
        success: false, 
        message: "ID de orden inválido" 
      });
    }

    const order = await orderModel.findById(order_id)
      .populate({
        path: 'user_id',
        select: 'full_name email role phone profile_image',
        model: userModel
      })
      .populate('cafeteria_id', 'name location')
      .populate('items.food_id', 'name price description')
      .lean();

    if (!order) {
      return res.status(404).json({ 
        success: false, 
        message: "Orden no encontrada" 
      });
    }

    // Formatear respuesta
    const response = {
      ...order,
      user_data: order.user_id ? {
        ...order.user_id,
        role_display: getRoleDisplayName(order.user_id.role)
      } : {
        _id: order.user_id,
        full_name: 'Usuario no disponible',
        role: 'unknown',
        role_display: 'No disponible'
      },
      items: order.items.map(item => ({
        ...item,
        total: item.quantity * (item.food_id?.price || 0),
        food_details: item.food_id || {
          _id: item.food_id,
          name: 'Producto no disponible',
          price: 0,
          description: ''
        }
      }))
    };

    res.json({
      success: true,
      data: response
    });

  } catch (error) {
    console.error('Error en getOrderDetails:', error);
    res.status(500).json({
      success: false,
      message: "Error al obtener detalle de orden",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// Actualizar estado de una orden
export const updateOrderStatus = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { order_id } = req.params;
    const { status, cancel_reason } = req.body;

    // Validaciones
    if (!mongoose.Types.ObjectId.isValid(order_id)) {
      await session.abortTransaction();
      return res.status(400).json({ 
        success: false, 
        message: "ID de orden inválido" 
      });
    }

    const validStatuses = ['pending', 'preparing', 'ready', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      await session.abortTransaction();
      return res.status(400).json({ 
        success: false, 
        message: "Estado no válido" 
      });
    }

    if (status === 'cancelled' && !cancel_reason?.trim()) {
      await session.abortTransaction();
      return res.status(400).json({ 
        success: false, 
        message: "Se requiere motivo de cancelación" 
      });
    }

    // Actualizar orden
    const updatedOrder = await orderModel.findByIdAndUpdate(
  order_id,
  {
    status,
    cancel_reason: status === 'cancelled' ? cancel_reason : undefined,
    updated_at: Date.now()
  },
  { new: true, session }
)
.populate({
  path: 'user_id',
  select: 'full_name email',
  model: userModel
})
.populate('cafeteria_id', 'name')
.populate('items.food_id', 'name') // este es el importante
.lean();


    if (!updatedOrder) {
      await session.abortTransaction();
      return res.status(404).json({ 
        success: false, 
        message: "Orden no encontrada" 
      });
    }

    await session.commitTransaction();

    // Enviar notificación si se canceló
    if (status === 'cancelled') {
  const itemsHtml = updatedOrder.items.map(item => `
    <li>
      ${item.food_id?.name || 'Producto'} - Cantidad: ${item.quantity} - Precio: C$${item.price.toFixed(2)}
      ${item.special_instructions ? `<br><em>Instrucciones: ${item.special_instructions}</em>` : ''}
    </li>
  `).join('');

  const mailOptions = {
    from: `"Sistema de Pedidos" <${process.env.EMAIL_FROM}>`,
    to: updatedOrder.user_id.email,
    subject: `Pedido Cancelado #${updatedOrder.confirmation_code}`,
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px;">
        <h2 style="color: #e74c3c;">Pedido Cancelado</h2>
        <p>Hola ${updatedOrder.user_id.full_name},</p>
        <p>Lamentamos informarte que tu pedido en <strong>${updatedOrder.cafeteria_id.name}</strong> ha sido cancelado.</p>
        
        <div style="background-color: #fdecea; padding: 15px; border-radius: 8px; margin: 15px 0;">
          <p><strong>Motivo:</strong> ${cancel_reason}</p>
          <p><strong>Código:</strong> ${updatedOrder.confirmation_code}</p>
          <p><strong>Total:</strong> C$${updatedOrder.total_amount.toFixed(2)}</p>
        </div>

        <h3 style="margin-top: 20px;">🛍️ Ítems del pedido</h3>
        <ul style="padding-left: 20px;">
          ${itemsHtml}
        </ul>

        <p>Si tienes alguna duda o necesitas más información, no dudes en contactarnos.</p>
        <p style="margin-top: 20px;">Gracias por utilizar <strong>FASTY</strong>.</p>
      </div>
    `
  };

  transporter.sendMail(mailOptions).catch(console.error);
}



    res.json({
      success: true,
      message: `Orden ${status === 'cancelled' ? 'cancelada' : 'actualizada'}`,
      data: updatedOrder
    });

  } catch (error) {
    await session.abortTransaction();
    console.error('Error en updateOrderStatus:', error);
    res.status(500).json({
      success: false,
      message: "Error al actualizar orden",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  } finally {
    session.endSession();
  }
};

export const getOrdersByUser = async (req, res) => {
  try {
    const { user_id } = req.body;
    if (!user_id) {
      return res.status(400).json({ success: false, message: "user_id is required" });
    }
    const orders = await orderModel.find({ user_id })
      .populate('user_id', 'name email')
      .populate('cafeteria_id', 'name')
      .populate('items.food_id', 'name price')
      .sort({ createdAt: -1 }); // Ordenar por fecha de creación descendente
    res.json({ success: true, data: orders });
  } catch (error) {
    console.log(error);
    res.status(500).json({ success: false, message: "Error fetching user orders" });
  }
};

// Cancelar órdenes expiradas (para ejecutar periódicamente)
export const cancelExpiredOrders = async () => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const thresholdTime = new Date(Date.now() - 30 * 60 * 1000); // 30 minutos atrás

    const result = await orderModel.updateMany(
      {
        status: 'pending',
        pickup_time: { $lt: thresholdTime }
      },
      {
        status: 'cancelled',
        cancel_reason: 'Tiempo de recogida expirado',
        updated_at: Date.now()
      },
      { session }
    );

    if (result.modifiedCount > 0) {
      console.log(`Canceladas ${result.modifiedCount} órdenes expiradas`);
      // Aquí podrías añadir notificaciones a los usuarios
    }

    await session.commitTransaction();
    return result;
  } catch (error) {
    await session.abortTransaction();
    console.error('Error cancelando órdenes expiradas:', error);
    throw error;
  } finally {
    session.endSession();
  }
};
