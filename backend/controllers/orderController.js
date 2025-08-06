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
  const cafeteria = await cafeteriaModel.findById(cafeteriaId);
  if (!cafeteria) throw new Error('Cafetería no encontrada');

  const owner = await userModel.findById(cafeteria.owner_id);
  if (!owner || !owner.email) throw new Error('Email del dueño de la cafetería no encontrado');
  const cafeteriaEmail = owner.email;

  const populatedOrder = await orderModel.findById(order._id)
    .populate('user_id', 'full_name role')
    .populate('items.food_id', 'name price discount_percentage is_discount_available public_discount_goal');

  const userRole = populatedOrder.user_id?.role;
  const itemsHtml = populatedOrder.items.map(item => {
    const food = item.food_id || {};
    const basePrice = food.price || 0;
    const isDiscountApplicable = food.is_discount_available && food.public_discount_goal?.includes(userRole);
    let discountAmount = 0;
    let finalPrice = basePrice;

    if (isDiscountApplicable && food.discount_percentage > 0) {
      discountAmount = basePrice * (food.discount_percentage / 100);
      finalPrice = basePrice - discountAmount;
    }

    const totalItemPrice = (finalPrice * item.quantity).toFixed(2);
    const discountText = isDiscountApplicable && discountAmount > 0 
      ? `<br><strong>Descuento:</strong> -C$${discountAmount.toFixed(2)} (${food.discount_percentage}%)`
      : '';

    return `
      <li style="margin-bottom: 10px;">
        <strong>Ítem:</strong> ${food.name || 'Producto no disponible'}<br>
        <strong>Cantidad:</strong> ${item.quantity}<br>
        <strong>Precio original:</strong> C$${basePrice.toFixed(2)}<br>
        ${discountText}<br>
        <strong>Precio final unitario:</strong> C$${finalPrice.toFixed(2)}<br>
        <strong>Total ítem:</strong> C$${totalItemPrice}<br>
        <strong>Instrucciones especiales:</strong> ${item.special_instructions || 'Ninguna'}
      </li>
    `;
  }).join('');

  const cafeteriaMailOptions = {
    from: '"FASTY" <no-reply@fasty.com>',
    to: cafeteriaEmail,
    subject: '📦 Nueva orden recibida - FASTY',
    html: `
      <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 700px; background-color: #f9f9f9; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
        <h2 style="color: #2d3436;">📢 Nueva Orden Recibida</h2>
        <p>Hola <strong>${cafeteria.name}</strong>,</p>
        <p>Se ha generado una nueva orden en tu cafetería. A continuación se detallan los datos:</p>

        <table style="width: 100%; margin-top: 10px; font-size: 15px;">
          <tr><td><strong>Cliente:</strong></td><td>${populatedOrder.user_id?.full_name || 'Usuario no disponible'}</td></tr>
          <tr><td><strong>Rol:</strong></td><td>${getRoleDisplayName(populatedOrder.user_id?.role) || 'Desconocido'}</td></tr>
          <tr><td><strong>Código de confirmación:</strong></td><td>${populatedOrder.confirmation_code}</td></tr>
          <tr><td><strong>Tipo de orden:</strong></td><td>${populatedOrder.order_type === 'local' ? 'En local' : 'Para llevar'}</td></tr>
          <tr><td><strong>Total:</strong></td><td>C$${populatedOrder.total_amount.toFixed(2)}</td></tr>
          <tr><td><strong>Hora de recogida:</strong></td><td>${new Date(populatedOrder.pickup_time).toLocaleString()}</td></tr>
          <tr><td><strong>Método de pago:</strong></td><td>${populatedOrder.payment_method}</td></tr>
        </table>

        <h3 style="margin-top: 20px; color: #0984e3;">🍽 Detalles del Pedido</h3>
        <ul style="padding-left: 18px;">
          ${itemsHtml}
        </ul>

        <p style="margin-top: 20px;">Por favor, preparen este pedido antes de la hora indicada.</p>

        <p style="font-size: 0.85em; color: #636e72; margin-top: 30px;">Este mensaje fue enviado automáticamente por FASTY.</p>
      </div>
    `
  };

  await transporter.sendMail(cafeteriaMailOptions);
};

// Configuración para enviar correo de notificación de entrega
const sendOrderDeliveredEmail = async (order) => {
  const populatedOrder = await orderModel.findById(order._id)
    .populate('user_id', 'full_name email role')
    .populate('cafeteria_id', 'name')
    .populate('items.food_id', 'name price discount_percentage is_discount_available public_discount_goal');

  const userRole = populatedOrder.user_id?.role;
  const itemsHtml = populatedOrder.items.map(item => {
    const food = item.food_id || {};
    const basePrice = food.price || 0;
    const isDiscountApplicable = food.is_discount_available && food.public_discount_goal?.includes(userRole);
    let discountAmount = 0;
    let finalPrice = basePrice;

    if (isDiscountApplicable && food.discount_percentage > 0) {
      discountAmount = basePrice * (food.discount_percentage / 100);
      finalPrice = basePrice - discountAmount;
    }

    const totalItemPrice = (finalPrice * item.quantity).toFixed(2);
    const discountText = isDiscountApplicable && discountAmount > 0 
      ? `<br><strong>Descuento:</strong> -C$${discountAmount.toFixed(2)} (${food.discount_percentage}%)`
      : '';

    return `
      <li style="margin-bottom: 10px;">
        <strong>Ítem:</strong> ${food.name || 'Producto no disponible'}<br>
        <strong>Cantidad:</strong> ${item.quantity}<br>
        <strong>Precio original:</strong> C$${basePrice.toFixed(2)}<br>
        ${discountText}<br>
        <strong>Precio final unitario:</strong> C$${finalPrice.toFixed(2)}<br>
        <strong>Total ítem:</strong> C$${totalItemPrice}<br>
        <strong>Instrucciones especiales:</strong> ${item.special_instructions || 'Ninguna'}
      </li>
    `;
  }).join('');

  const userMailOptions = {
    from: `"FASTY - Notificaciones" <${process.env.EMAIL_FROM}>`,
    to: populatedOrder.user_id.email,
    subject: `✅ Pedido entregado - Código ${populatedOrder.confirmation_code}`,
    html: `
      <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 700px; background-color: #e6fffa; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
        <h2 style="color: #38a169;">Tu pedido ha sido entregado</h2>
        <p>Hola <strong>${populatedOrder.user_id.full_name}</strong>,</p>
        <p>¡Buenas noticias! Tu pedido en <strong>${populatedOrder.cafeteria_id.name}</strong> ha sido marcado como entregado.</p>

        <div style="background-color: #e6fffa; padding: 15px; border-radius: 6px; margin: 15px 0;">
          <p><strong>Código del pedido:</strong> ${populatedOrder.confirmation_code}</p>
          <p><strong>Tipo de orden:</strong> ${populatedOrder.order_type === 'local' ? 'En local' : 'Para llevar'}</p>
          <p><strong>Total:</strong> C$${populatedOrder.total_amount.toFixed(2)}</p>
          <p><strong>Hora de recogida:</strong> ${new Date(populatedOrder.pickup_time).toLocaleString()}</p>
        </div>

        <h3 style="color: #38a169;">📝 Detalles del pedido:</h3>
        <ul style="padding-left: 18px;">
          ${itemsHtml}
        </ul>

        <p style="margin-top: 20px;">Gracias por usar FASTY. ¡Esperamos que disfrutes tu pedido!</p>

        <p style="font-size: 0.85em; color: #636e72; margin-top: 30px;">Este correo fue enviado automáticamente por FASTY.</p>
      </div>
    `
  };

  await transporter.sendMail(userMailOptions);
};

// Crear nueva orden
export const createOrder = async (req, res) => {
  try {
    const items = req.body.items;
    const userId = req.body.user_id;
    const orderType = req.body.order_type;
    const user = await userModel.findById(userId).select('role');

    // Validate order_type
    if (!['local', 'out'].includes(orderType)) {
      return res.status(400).json({ 
        success: false, 
        message: "El tipo de orden debe ser 'local' o 'out'" 
      });
    }

    // Validate availability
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

    // Calculate total with discounts based on role
    let total_amount = 0;
    const updatedItems = await Promise.all(items.map(async (item) => {
      const food = await foodModel.findById(item.food_id);
      let itemPrice = food.price;
      if (food.is_discount_available && food.discount_percentage > 0 && 
          food.public_discount_goal.includes(user.role)) {
        const discount = itemPrice * (food.discount_percentage / 100);
        itemPrice -= discount;
      }
      const totalItemPrice = itemPrice * item.quantity;
      total_amount += totalItemPrice;
      return { ...item, price: itemPrice };
    }));

    // Convert pickup_time to Date
    const pickupTime = req.body.pickup_time ? new Date(req.body.pickup_time) : new Date();
    if (isNaN(pickupTime.getTime())) {
      return res.status(400).json({ success: false, message: "Formato de hora de recogida inválido" });
    }

    // Create order
    const order = new orderModel({
      user_id: userId,
      cafeteria_id: req.body.cafeteria_id,
      items: updatedItems,
      total_amount,
      pickup_time: pickupTime,
      payment_method: req.body.payment_method,
      order_type: orderType,
      confirmation_code: req.body.confirmation_code,
      rating: req.body.rating,
      feedback: req.body.feedback
    });

    await order.save();

    // Update inventory
    for (const item of updatedItems) {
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

    if (!mongoose.Types.ObjectId.isValid(cafeteria_id)) {
      return res.status(400).json({ 
        success: false, 
        message: "ID de cafetería inválido" 
      });
    }

    const query = { cafeteria_id };
    if (status && ['pending', 'confirmed', 'preparing', 'delivered', 'completed', 'cancelled'].includes(status)) {
      query.status = status;
    }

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
      order_type_display: order.order_type === 'local' ? 'En local' : 'Para llevar',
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
      order_type_display: order.order_type === 'local' ? 'En local' : 'Para llevar',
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

    if (!mongoose.Types.ObjectId.isValid(order_id)) {
      await session.abortTransaction();
      return res.status(400).json({ 
        success: false, 
        message: "ID de orden inválido" 
      });
    }

    const validStatuses = ['pending', 'confirmed', 'preparing', 'delivered', 'completed', 'cancelled'];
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

    const order = await orderModel.findById(order_id).session(session);
    if (!order) {
      await session.abortTransaction();
      return res.status(404).json({ 
        success: false, 
        message: "Orden no encontrada" 
      });
    }

    // Validate status transitions
    const validTransitions = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['preparing', 'cancelled'],
      preparing: ['delivered', 'cancelled'],
      ready: ['delivered', 'cancelled'],
      delivered: ['completed'],
      completed: [],
      cancelled: []
    };

    if (!validTransitions[order.status].includes(status)) {
      await session.abortTransaction();
      return res.status(400).json({ 
        success: false, 
        message: `No se puede cambiar el estado de ${order.status} a ${status}`
      });
    }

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
        select: 'full_name email role',
        model: userModel
      })
      .populate('cafeteria_id', 'name')
      .populate({
        path: 'items.food_id',
        select: 'name price',
        model: 'food'
      })
      .lean();

    if (!updatedOrder) {
      await session.abortTransaction();
      return res.status(404).json({ 
        success: false, 
        message: "Orden no encontrada" 
      });
    }

    await session.commitTransaction();

    if (status === 'cancelled') {
      const itemsHtml = updatedOrder.items.map(item => {
        const food = item.food_id || {};
        const basePrice = food.price || 0;
        const isDiscountApplicable = food.is_discount_available && food.public_discount_goal?.includes(updatedOrder.user_id?.role);
        let discountAmount = 0;
        let finalPrice = basePrice;

        if (isDiscountApplicable && food.discount_percentage > 0) {
          discountAmount = basePrice * (food.discount_percentage / 100);
          finalPrice = basePrice - discountAmount;
        }

        const totalItemPrice = (finalPrice * item.quantity).toFixed(2);
        const discountText = isDiscountApplicable && discountAmount > 0 
          ? `<br><strong>Descuento:</strong> -C$${discountAmount.toFixed(2)} (${food.discount_percentage}%)`
          : '';

        return `
          <li style="margin-bottom: 10px;">
            <strong>${food.name || 'Producto eliminado'}</strong><br>
            Cantidad: ${item.quantity}<br>
            Precio original: C$${basePrice.toFixed(2)}${discountText}<br>
            Precio final unitario: C$${finalPrice.toFixed(2)}<br>
            Total ítem: C$${totalItemPrice}<br>
            Instrucciones: ${item.special_instructions || 'Ninguna'}
          </li>
        `;
      }).join('');

      const mailOptions = {
        from: `"FASTY - Notificaciones" <${process.env.EMAIL_FROM}>`,
        to: updatedOrder.user_id.email,
        subject: `❌ Pedido cancelado - Código ${updatedOrder.confirmation_code}`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 700px; background-color: #fff3f3; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
            <h2 style="color: #e74c3c;">Tu pedido ha sido cancelado</h2>
            <p>Hola <strong>${updatedOrder.user_id.full_name}</strong>,</p>
            <p>Lamentamos informarte que tu pedido en <strong>${updatedOrder.cafeteria_id.name}</strong> ha sido cancelado.</p>

            <div style="background-color: #fce4e4; padding: 15px; border-radius: 6px; margin: 15px 0;">
              <p><strong>Motivo:</strong> ${cancel_reason}</p>
              <p><strong>Código del pedido:</strong> ${updatedOrder.confirmation_code}</p>
              <p><strong>Tipo de orden:</strong> ${updatedOrder.order_type === 'local' ? 'En local' : 'Para llevar'}</p>
              <p><strong>Total:</strong> C$${updatedOrder.total_amount.toFixed(2)}</p>
            </div>

            <h3 style="color: #d63031;">📝 Detalles del pedido cancelado:</h3>
            <ul style="padding-left: 18px;">
              ${itemsHtml}
            </ul>

            <p style="margin-top: 20px;">Puedes realizar un nuevo pedido desde la plataforma cuando desees.</p>

            <p style="font-size: 0.85em; color: #636e72; margin-top: 30px;">Este correo fue enviado automáticamente por FASTY.</p>
          </div>
        `
      };

      await transporter.sendMail(mailOptions).catch(console.error);
    } else if (status === 'delivered') {
      await sendOrderDeliveredEmail(updatedOrder);
    }

    res.json({
      success: true,
      message: `Orden ${status === 'cancelled' ? 'cancelada' : status === 'delivered' ? 'marcada como entregada' : 'actualizada'}`,
      data: {
        ...updatedOrder,
        order_type_display: updatedOrder.order_type === 'local' ? 'En local' : 'Para llevar'
      }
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

// Obtener órdenes por usuario
export const getOrdersByUser = async (req, res) => {
  try {
    const { user_id } = req.body;
    if (!user_id) {
      return res.status(400).json({ success: false, message: "user_id is required" });
    }
    const orders = await orderModel.find({ user_id })
      .populate('user_id', 'name email role')
      .populate('cafeteria_id', 'name')
      .populate({
        path: 'items.food_id',
        select: 'name price discount_percentage is_discount_available public_discount_goal'
      })
      .sort({ created_at: -1 })
      .lean();

    const processedOrders = orders.map(order => ({
      ...order,
      order_type_display: order.order_type === 'local' ? 'En local' : 'Para llevar',
      items: order.items.map(item => ({
        ...item,
        total: item.quantity * (item.food_id?.price || 0)
      }))
    }));

    res.json({ success: true, data: processedOrders });
  } catch (error) {
    console.error('Error en getOrdersByUser:', error);
    res.status(500).json({ success: false, message: "Error fetching user orders" });
  }
};

// Cancelar órdenes expiradas
export const cancelExpiredOrders = async () => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const thresholdTime = new Date(Date.now() - 30 * 60 * 1000);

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

// Cancelar una orden
export const cancelOrder = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { order_id } = req.params;
    const { cancel_reason } = req.body;

    if (!mongoose.Types.ObjectId.isValid(order_id)) {
      await session.abortTransaction();
      return res.status(400).json({ 
        success: false, 
        message: "ID de orden inválido" 
      });
    }

    if (!cancel_reason?.trim()) {
      await session.abortTransaction();
      return res.status(400).json({ 
        success: false, 
        message: "Se requiere motivo de cancelación" 
      });
    }

    const order = await orderModel.findById(order_id).session(session);
    if (!order) {
      await session.abortTransaction();
      return res.status(404).json({ 
        success: false, 
        message: "Orden no encontrada" 
      });
    }

    if (order.status === 'cancelled') {
      await session.abortTransaction();
      return res.status(400).json({ 
        success: false, 
        message: "La orden ya está cancelada" 
      });
    }
    if (order.status === 'completed') {
      await session.abortTransaction();
      return res.status(400).json({ 
        success: false, 
        message: "No se puede cancelar una orden completada" 
      });
    }

    const cafeteria = await cafeteriaModel.findById(order.cafeteria_id).session(session);
    if (!cafeteria) {
      await session.abortTransaction();
      throw new Error('Cafetería no encontrada');
    }
    const owner = await userModel.findById(cafeteria.owner_id).session(session);
    if (!owner || !owner.email) {
      await session.abortTransaction();
      throw new Error('Email del dueño de la cafetería no encontrado');
    }
    const cafeteriaEmail = owner.email;

    for (const item of order.items) {
      await foodModel.findByIdAndUpdate(
        item.food_id,
        { $inc: { daily_quantity: item.quantity } },
        { session }
      );
    }

    const updatedOrder = await orderModel.findByIdAndUpdate(
      order_id,
      {
        status: 'cancelled',
        cancel_reason,
        updated_at: Date.now()
      },
      { new: true, session }
    )
      .populate({
        path: 'user_id',
        select: 'full_name email role',
        model: userModel
      })
      .populate('cafeteria_id', 'name')
      .populate({
        path: 'items.food_id',
        select: 'name price discount_percentage is_discount_available public_discount_goal',
        model: 'food'
      })
      .lean();

    await session.commitTransaction();

    const itemsHtml = updatedOrder.items.map(item => {
      const food = item.food_id || {};
      const basePrice = food.price || 0;
      const userRole = updatedOrder.user_id?.role;
      const isDiscountApplicable = food.is_discount_available && food.public_discount_goal?.includes(userRole);
      let discountAmount = 0;
      let finalPrice = basePrice;

      if (isDiscountApplicable && food.discount_percentage > 0) {
        discountAmount = basePrice * (food.discount_percentage / 100);
        finalPrice = basePrice - discountAmount;
      }

      const totalItemPrice = (finalPrice * item.quantity).toFixed(2);
      const discountText = isDiscountApplicable && discountAmount > 0 
        ? `<br><strong>Descuento:</strong> -C$${discountAmount.toFixed(2)} (${food.discount_percentage}%)`
        : '';

      return `
        <li style="margin-bottom: 10px;">
          <strong>${food.name || 'Producto eliminado'}</strong><br>
          Cantidad: ${item.quantity}<br>
          Precio original: C$${basePrice.toFixed(2)}${discountText}<br>
          Precio final unitario: C$${finalPrice.toFixed(2)}<br>
          Total ítem: C$${totalItemPrice}<br>
          Instrucciones: ${item.special_instructions || 'Ninguna'}
        </li>
      `;
    }).join('');

    const userMailOptions = {
      from: `"FASTY - Notificaciones" <${process.env.EMAIL_FROM}>`,
      to: updatedOrder.user_id.email,
      subject: `❌ Pedido cancelado - Código ${updatedOrder.confirmation_code}`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 700px; background-color: #fff3f3; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
          <h2 style="color: #e74c3c;">Haz cancelado tu pedido</h2>
          <p>Hola <strong>${updatedOrder.user_id.full_name}</strong>,</p>
          <p>Se te notifica que has cancelado tu pedido en <strong>${updatedOrder.cafeteria_id.name}</strong>. La orden fue cancelada exitosamente.</p>

          <div style="background-color: #fce4e4; padding: 15px; border-radius: 6px; margin: 15px 0;">
            <p><strong>Motivo:</strong> ${cancel_reason}</p>
            <p><strong>Código del pedido:</strong> ${updatedOrder.confirmation_code}</p>
            <p><strong>Tipo de orden:</strong> ${updatedOrder.order_type === 'local' ? 'En local' : 'Para llevar'}</p>
            <p><strong>Total:</strong> C$${updatedOrder.total_amount.toFixed(2)}</p>
          </div>

          <h3 style="color: #d63031;">📝 Detalles del pedido cancelado:</h3>
          <ul style="padding-left: 18px;">
            ${itemsHtml}
          </ul>

          <p style="margin-top: 20px;">Puedes realizar un nuevo pedido desde la plataforma cuando desees.</p>

          <p style="font-size: 0.85em; color: #636e72; margin-top: 30px;">Este correo fue enviado automáticamente por FASTY.</p>
        </div>
      `
    };

    const cafeteriaMailOptions = {
      from: `"FASTY - Notificaciones" <${process.env.EMAIL_FROM}>`,
      to: cafeteriaEmail,
      subject: `❌ Orden cancelada - Código ${updatedOrder.confirmation_code}`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 700px; background-color: #fff3f3; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
          <h2 style="color: #e74c3c;">Orden Cancelada</h2>
          <p>Hola <strong>${cafeteria.name}</strong>,</p>
          <p>La orden con código <strong>${updatedOrder.confirmation_code}</strong> ha sido cancelada por el usuario.</p>

          <div style="background-color: #fce4e4; padding: 15px; border-radius: 6px; margin: 15px 0;">
            <p><strong>Motivo:</strong> ${cancel_reason}</p>
            <p><strong>Cliente:</strong> ${updatedOrder.user_id?.full_name || 'Usuario no disponible'}</p>
            <p><strong>Rol:</strong> ${getRoleDisplayName(updatedOrder.user_id?.role) || 'Desconocido'}</p>
            <p><strong>Código del pedido:</strong> ${updatedOrder.confirmation_code}</p>
            <p><strong>Tipo de orden:</strong> ${updatedOrder.order_type === 'local' ? 'En local' : 'Para llevar'}</p>
            <p><strong>Total:</strong> C$${updatedOrder.total_amount.toFixed(2)}</p>
          </div>

          <h3 style="color: #d63031;">📝 Detalles del pedido cancelado:</h3>
          <ul style="padding-left: 18px;">
            ${itemsHtml}
          </ul>

          <p style="font-size: 0.85em; color: #636e72; margin-top: 30px;">Este correo fue enviado automáticamente por FASTY.</p>
        </div>
      `
    };

    await Promise.all([
      transporter.sendMail(userMailOptions),
      transporter.sendMail(cafeteriaMailOptions)
    ]);

    res.json({
      success: true,
      message: "Orden cancelada exitosamente",
      data: {
        ...updatedOrder,
        order_type_display: updatedOrder.order_type === 'local' ? 'En local' : 'Para llevar'
      }
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('Error en cancelOrder:', error);
    res.status(500).json({
      success: false,
      message: "Error al cancelar la orden",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  } finally {
    session.endSession();
  }
};