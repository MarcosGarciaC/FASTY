import mongoose from 'mongoose';
import orderModel from '../models/orderModel.js';
import userModel from '../models/userModel.js';
import cafeteriaModel from '../models/cafetinModel.js';
import foodModel from '../models/foodModel.js';
import nodemailer from 'nodemailer';
import webpush from 'web-push';
import DeviceToken from "../models/deviceTokenModel.js";
import admin from "../config/firebase.js";

// Modelo de Suscripción
const subscriptionSchema = new mongoose.Schema({
  endpoint: { type: String, required: true, unique: true },
  keys: {
    p256dh: { type: String, required: true },
    auth: { type: String, required: true }
  },
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });
const Subscription = mongoose.model('Subscription', subscriptionSchema);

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
  if (!cafeteria) {
    throw new Error('Cafeteria not found');
  }

  const owner = await userModel.findById(cafeteria.owner_id);
  if (!owner || !owner.email) {
    throw new Error('Cafeteria owner email not found');
  }
  const cafeteriaEmail = owner.email;

  const populatedOrder = await orderModel.findById(order._id)
    .populate('items.food_id', 'name price extra_price extras');

  const itemsHtml = populatedOrder.items.map(item => `
    <li>
      <strong>Ítem:</strong> ${item.food_id?.name || 'Producto no disponible'}<br>
      <strong>Cantidad:</strong> ${item.quantity}<br>
      <strong>Precio unitario:</strong> C$${item.price.toFixed(2)}<br>
      ${item.bastimento ? `<strong>Bastimento:</strong> ${item.bastimento} (+C$${item.additional_price.toFixed(2)})<br>` : ''}
      ${item.selected_extras?.length > 0 ? `<strong>Extras:</strong> ${item.selected_extras.map(e => `${e.name} (+C$${e.price.toFixed(2)})`).join(', ')}<br>` : ''}
      <strong>Instrucciones especiales:</strong> ${item.special_instructions || 'Ninguna'}
    </li>
  `).join('');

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
          <tr><td><strong>Cliente:</strong></td><td>${order.user_id?.full_name || 'Usuario no disponible'}</td></tr>
          <tr><td><strong>Rol:</strong></td><td>${getRoleDisplayName(order.user_id?.role) || 'Desconocido'}</td></tr>
          <tr><td><strong>Código de confirmación:</strong></td><td>${order.confirmation_code}</td></tr>
          <tr><td><strong>Total:</strong></td><td>C$${order.total_amount.toFixed(2)}</td></tr>
          <tr><td><strong>Hora de recogida:</strong></td><td>${new Date(order.pickup_time).toLocaleString()}</td></tr>
          <tr><td><strong>Método de pago:</strong></td><td>${order.payment_method}</td></tr>
        </table>
        <h3 style="margin-top: 20px; color: #0984e3;">🍽 Detalles del Pedido</h3>
        <ul style="padding-left: 18px;">
          ${itemsHtml}
        </ul>
        <p style="margin-top: 20px;">Por favor, confirma esta orden (acepta o rechaza) en los próximos 10 minutos para evitar cancelación automática.</p>
        <p style="margin-top: 20px;">Gestiona esta orden desde tu panel de administración: <a href="https://adminslot.netlify.app/login" style="color: #0984e3; text-decoration: underline;">Inicia sesión aquí</a></p>
        <p style="font-size: 0.85em; color: #636e72; margin-top: 30px;">Este mensaje fue enviado automáticamente por FASTY.</p>
      </div>
    `
  };

  await transporter.sendMail(cafeteriaMailOptions);

  // Enviar notificación push a la cafetería
  const payload = JSON.stringify({
    title: `📦 Nueva orden recibida - Código ${order.confirmation_code}`,
    body: `Nueva orden en ${cafeteria.name} por C$${order.total_amount.toFixed(2)}. Confirma en 10 minutos.`,
    url: `/cafeteria/${cafeteriaId}/orders`
  });

  const subscriptions = await Subscription.find({ user_id: owner._id });
  for (const sub of subscriptions) {
    try {
      await webpush.sendNotification(sub.toObject(), payload);
    } catch (err) {
      if (err.statusCode === 410 || err.statusCode === 404) {
        await Subscription.deleteOne({ _id: sub._id });
        console.log('Suscripción eliminada (expirada):', sub.endpoint);
      }
    }
  }
};

// Crear nueva orden
export const createOrder = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const {
      user_id,
      cafeteria_id,
      items,
      total_amount,
      pickup_time,
      payment_method,
      order_type,
      confirmation_code,
      rating,
      feedback
    } = req.body;

    // Validar existencia de user y cafeteria
    const user = await userModel.findById(user_id).session(session);
    if (!user) {
      throw new Error('Usuario no encontrado');
    }

    const cafeteria = await cafeteriaModel.findById(cafeteria_id).session(session);
    if (!cafeteria) {
      throw new Error('Cafetería no encontrada');
    }

    // Validar items
    for (const item of items) {
      const food = await foodModel.findById(item.food_id).session(session);
      if (!food) {
        throw new Error(`Comida con ID ${item.food_id} no encontrada`);
      }
      if (!food.is_available) {
        throw new Error(`La comida ${food.name} no está disponible`);
      }
      if (item.quantity > food.daily_quantity) {
        throw new Error(`La cantidad solicitada para ${food.name} (${item.quantity}) excede la cantidad diaria disponible (${food.daily_quantity})`);
      }

      // Validar selected_extras
      if (item.selected_extras && item.selected_extras.length > 0) {
        console.log(`Validando extras para ${food.name}:`, JSON.stringify(item.selected_extras, null, 2));
        console.log(`Extras disponibles en food.extras:`, JSON.stringify(food.extras, null, 2));
        for (const extra of item.selected_extras) {
          if (!extra.name || typeof extra.price !== 'number') {
            throw new Error(`Formato inválido para el extra en ${food.name}: ${JSON.stringify(extra)}`);
          }
          const foundExtra = food.extras.find(e => e.name === extra.name && e.is_available);
          if (!foundExtra) {
            throw new Error(`El extra ${extra.name} no está disponible o no existe para ${food.name}`);
          }
          if (foundExtra.additional_price !== extra.price) {
            throw new Error(`El precio del extra ${extra.name} (${extra.price}) no coincide con el precio esperado (${foundExtra.additional_price}) para ${food.name}`);
          }
        }
      }

      // Validar bastimento
      if (item.bastimento) {
        console.log(`Validando bastimento para ${food.name}:`, item.bastimento);
        console.log(`Bastimentos disponibles en food.bastimentos:`, JSON.stringify(food.bastimentos, null, 2));
        const validBastimento = food.bastimentos.find(b => b.name === item.bastimento && b.is_available);
        if (!validBastimento) {
          throw new Error(`El bastimento ${item.bastimento} no está disponible o no existe para ${food.name}`);
        }
        if (validBastimento.additional_price !== item.additional_price) {
          throw new Error(`El precio del bastimento ${item.bastimento} (${item.additional_price}) no coincide con el precio esperado (${validBastimento.additional_price}) para ${food.name}`);
        }
      }
    }

    // Crear la orden
    const order = new orderModel({
      user_id,
      cafeteria_id,
      items,
      total_amount,
      pickup_time: new Date(pickup_time),
      payment_method,
      order_type,
      confirmation_code,
      rating,
      feedback
    });

    await order.save({ session });

    // Restar inventario
    for (const item of items) {
      await foodModel.findByIdAndUpdate(
        item.food_id,
        { $inc: { daily_quantity: -item.quantity } },
        { session }
      );
    }

    await session.commitTransaction();

    // Confirmación por correo
    await sendOrderConfirmationEmail(order, cafeteria_id);

    // Notificación push a empleados/owner de la cafetería
    const tokens = await DeviceToken.find({ cafeteria_id }).select("fcmToken");

    if (tokens.length > 0) {
      const message = {
        notification: {
          title: "📦 Nueva orden recibida",
          body: `Orden por C$${Number(total_amount).toFixed(2)} creada en tu cafetería. Confírmala en 10 min.`,
        },
        data: {
          orderId: String(order._id),
          cafeteriaId: String(cafeteria_id),
        },
        webpush: {
          notification: {
            icon: "https://fastynic.com/Fasty32px.png",
            click_action: "https://fastynic.com/dashboard/orders",
          },
        },
        tokens: tokens.map((t) => t.fcmToken),
      };

      const response = await admin.messaging().sendEachForMulticast(message);

      // Limpieza de tokens inválidos
      const invalidTokens = [];
      response.responses.forEach((resp, idx) => {
        if (!resp.success) {
          console.error("❌ Error enviando a token:", tokens[idx].fcmToken, resp.error?.message);
          if (resp.error?.code === "messaging/registration-token-not-registered") {
            invalidTokens.push(tokens[idx].fcmToken);
          }
        }
      });

      if (invalidTokens.length > 0) {
        await DeviceToken.deleteMany({ fcmToken: { $in: invalidTokens } });
        console.log("🧹 Tokens inválidos eliminados:", invalidTokens.length);
      }

      console.log("📨 Notificaciones enviadas:", response.successCount, "de", tokens.length);
    } else {
      console.log("⚠️ No hay tokens registrados para esta cafetería.");
    }

    res.json({
      success: true,
      message: "Orden creada correctamente",
      data: order,
    });
  } catch (error) {
    await session.abortTransaction();
    console.error("❌ Error en createOrder:", error);
    res.status(400).json({
      success: false,
      message: error.message
    });
  } finally {
    session.endSession();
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
      .populate('items.food_id', 'name price extra_price extras')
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
      items: order.items.map(item => ({
        ...item,
        total: item.quantity * (item.price + (item.food_id?.extra_price || 0) * (item.selected_extras?.length || 0) + (item.additional_price || 0))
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
      .populate('items.food_id', 'name price extra_price extras description')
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
      items: order.items.map(item => ({
        ...item,
        total: item.quantity * (item.price + (item.food_id?.extra_price || 0) * (item.selected_extras?.length || 0) + (item.additional_price || 0)),
        food_details: item.food_id || {
          _id: item.food_id,
          name: 'Producto no disponible',
          price: 0,
          extra_price: 0,
          extras: [],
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
      return res.status(400).json({ 
        success: false, 
        message: "Orden no encontrada" 
      });
    }

    if (status === 'delivered' && !['preparing', 'ready', 'confirmed', 'completed'].includes(order.status)) {
      await session.abortTransaction();
      return res.status(400).json({ 
        success: false, 
        message: "No se puede marcar como entregada desde el estado actual" 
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
      select: 'name price extra_price extras',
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

    const itemsHtml = updatedOrder.items.map(item => `
      <li style="margin-bottom: 10px;">
        <strong>${item.food_id?.name || 'Producto eliminado'}</strong><br>
        Cantidad: ${item.quantity} | Precio unitario: C$${item.price.toFixed(2)}<br>
        ${item.bastimento ? `Bastimento: ${item.bastimento} (+C$${item.additional_price.toFixed(2)})<br>` : ''}
        ${item.selected_extras?.length > 0 ? `Extras: ${item.selected_extras.map(e => `${e.name} (+C$${e.price.toFixed(2)})`).join(', ')}<br>` : ''}
        Instrucciones: ${item.special_instructions || 'Ninguna'}
      </li>
    `).join('');

    const subscriptions = await Subscription.find({ user_id: updatedOrder.user_id._id });
    if (status === 'cancelled') {
      const mailOptions = {
        from: `"FASTY - Notificaciones" <${process.env.EMAIL_USER}>`,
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

      await transporter.sendMail(mailOptions);

      const payload = JSON.stringify({
        title: `❌ Pedido cancelado - Código ${updatedOrder.confirmation_code}`,
        body: `Tu pedido en ${updatedOrder.cafeteria_id.name} fue cancelado: ${cancel_reason}`,
        url: '/orders'
      });

      await Promise.allSettled(subscriptions.map(sub =>
        webpush.sendNotification(sub.toObject(), payload).catch(err => {
          if (err.statusCode === 410 || err.statusCode === 404) {
            Subscription.deleteOne({ _id: sub._id });
            console.log('Suscripción eliminada (expirada):', sub.endpoint);
          }
        })
      ));
    }

    if (status === 'delivered') {
      const mailOptions = {
        from: `"FASTY - Notificaciones" <${process.env.EMAIL_USER}>`,
        to: updatedOrder.user_id.email,
        subject: `📦 Pedido entregado - Código ${updatedOrder.confirmation_code}`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 700px; background-color: #e6ffed; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
            <h2 style="color: #2ecc71;">¡Tu pedido ha sido entregado!</h2>
            <p>Hola <strong>${updatedOrder.user_id.full_name}</strong>,</p>
            <p>Tu pedido en <strong>${updatedOrder.cafeteria_id.name}</strong> ha sido marcado como entregado.</p>
            <div style="background-color: #d4f7e1; padding: 15px; border-radius: 6px; margin: 15px 0;">
              <p><strong>Código del pedido:</strong> ${updatedOrder.confirmation_code}</p>
              <p><strong>Total:</strong> C$${updatedOrder.total_amount.toFixed(2)}</p>
              <p><strong>Hora de recogida:</strong> ${new Date(updatedOrder.pickup_time).toLocaleString()}</p>
            </div>
            <h3 style="color: #27ae60;">📝 Detalles del pedido:</h3>
            <ul style="padding-left: 18px;">
              ${itemsHtml}
            </ul>
            <p style="margin-top: 20px;">¡Gracias por usar FASTY!</p>
            <p style="font-size: 0.85em; color: #636e72; margin-top: 30px;">Este correo fue enviado automáticamente por FASTY.</p>
          </div>
        `
      };

      await transporter.sendMail(mailOptions);

      const payload = JSON.stringify({
        title: `📦 Pedido entregado - Código ${updatedOrder.confirmation_code}`,
        body: `Tu pedido en ${updatedOrder.cafeteria_id.name} ha sido entregado.`,
        url: '/orders'
      });

      await Promise.allSettled(subscriptions.map(sub =>
        webpush.sendNotification(sub.toObject(), payload).catch(err => {
          if (err.statusCode === 410 || err.statusCode === 404) {
            Subscription.deleteOne({ _id: sub._id });
            console.log('Suscripción eliminada (expirada):', sub.endpoint);
          }
        })
      ));
    }

    res.json({
      success: true,
      message: `Orden ${status === 'cancelled' ? 'cancelada' : status === 'delivered' ? 'entregada' : 'actualizada'}`,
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

// Obtener órdenes por usuario
export const getOrdersByUser = async (req, res) => {
  try {
    const { user_id } = req.body;
    if (!user_id) {
      return res.status(400).json({ success: false, message: "user_id is required" });
    }
    const orders = await orderModel.find({ user_id })
      .populate('user_id', 'name email')
      .populate('cafeteria_id', 'name')
      .populate('items.food_id', 'name price extra_price extras')
      .sort({ created_at: -1 });
    res.json({ success: true, data: orders });
  } catch (error) {
    console.error(error);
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

      // Obtener órdenes canceladas para enviar notificaciones
      const cancelledOrders = await orderModel.find({
        status: 'cancelled',
        updated_at: { $gte: thresholdTime }
      })
      .populate('user_id', 'full_name email role')
      .populate('cafeteria_id', 'name owner_id')
      .populate('items.food_id', 'name price extra_price extras')
      .session(session)
      .lean();

      for (const order of cancelledOrders) {
        const owner = await userModel.findById(order.cafeteria_id.owner_id).session(session);
        const cafeteriaEmail = owner?.email;

        const itemsHtml = order.items.map(item => `
          <li style="margin-bottom: 10px;">
            <strong>${item.food_id?.name || 'Producto eliminado'}</strong><br>
            Cantidad: ${item.quantity} | Precio unitario: C$${item.price.toFixed(2)}<br>
            ${item.bastimento ? `Bastimento: ${item.bastimento} (+C$${item.additional_price.toFixed(2)})<br>` : ''}
            ${item.selected_extras?.length > 0 ? `Extras: ${item.selected_extras.map(e => `${e.name} (+C$${e.price.toFixed(2)})`).join(', ')}<br>` : ''}
            Instrucciones: ${item.special_instructions || 'Ninguna'}
          </li>
        `).join('');

        const userMailOptions = {
          from: `"FASTY - Notificaciones" <${process.env.EMAIL_USER}>`,
          to: order.user_id.email,
          subject: `❌ Pedido cancelado - Código ${order.confirmation_code}`,
          html: `
            <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 700px; background-color: #fff3f3; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
              <h2 style="color: #e74c3c;">Tu pedido ha sido cancelado</h2>
              <p>Hola <strong>${order.user_id.full_name}</strong>,</p>
              <p>Lamentamos informarte que tu pedido en <strong>${order.cafeteria_id.name}</strong> ha sido cancelado.</p>
              <div style="background-color: #fce4e4; padding: 15px; border-radius: 6px; margin: 15px 0;">
                <p><strong>Motivo:</strong> Tiempo de recogida expirado</p>
                <p><strong>Código del pedido:</strong> ${order.confirmation_code}</p>
                <p><strong>Total:</strong> C$${order.total_amount.toFixed(2)}</p>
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
          from: `"FASTY - Notificaciones" <${process.env.EMAIL_USER}>`,
          to: cafeteriaEmail,
          subject: `❌ Orden cancelada - Código ${order.confirmation_code}`,
          html: `
            <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 700px; background-color: #fff3f3; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
              <h2 style="color: #e74c3c;">Orden Cancelada</h2>
              <p>Hola <strong>${order.cafeteria_id.name}</strong>,</p>
              <p>La orden con código <strong>${order.confirmation_code}</strong> ha sido cancelada automáticamente.</p>
              <div style="background-color: #fce4e4; padding: 15px; border-radius: 6px; margin: 15px 0;">
                <p><strong>Motivo:</strong> Tiempo de recogida expirado</p>
                <p><strong>Cliente:</strong> ${order.user_id?.full_name || 'Usuario no disponible'}</p>
                <p><strong>Rol:</strong> ${getRoleDisplayName(order.user_id?.role) || 'Desconocido'}</p>
                <p><strong>Código del pedido:</strong> ${order.confirmation_code}</p>
                <p><strong>Total:</strong> C$${order.total_amount.toFixed(2)}</p>
              </div>
              <h3 style="color: #d63031;">📝 Detalles del pedido cancelado:</h3>
              <ul style="padding-left: 18px;">
                ${itemsHtml}
              </ul>
              <p style="font-size: 0.85em; color: #636e72; margin-top: 30px;">Este correo fue enviado automáticamente por FASTY.</p>
            </div>
          `
        };

        const userPayload = JSON.stringify({
          title: `❌ Pedido cancelado - Código ${order.confirmation_code}`,
          body: `Tu pedido en ${order.cafeteria_id.name} fue cancelado: Tiempo de recogida expirado.`,
          url: '/orders'
        });

        const cafeteriaPayload = JSON.stringify({
          title: `❌ Orden cancelada - Código ${order.confirmation_code}`,
          body: `La orden no fue recogida a tiempo.`,
          url: `/cafeteria/${order.cafeteria_id._id}/orders`
        });

        const userSubscriptions = await Subscription.find({ user_id: order.user_id._id });
        const cafeteriaSubscriptions = await Subscription.find({ user_id: owner._id });

        await Promise.allSettled([
          transporter.sendMail(userMailOptions),
          transporter.sendMail(cafeteriaMailOptions),
          ...userSubscriptions.map(sub =>
            webpush.sendNotification(sub.toObject(), userPayload).catch(err => {
              if (err.statusCode === 410 || err.statusCode === 404) {
                Subscription.deleteOne({ _id: sub._id });
                console.log('Suscripción eliminada (expirada):', sub.endpoint);
              }
            })
          ),
          ...cafeteriaSubscriptions.map(sub =>
            webpush.sendNotification(sub.toObject(), cafeteriaPayload).catch(err => {
              if (err.statusCode === 410 || err.statusCode === 404) {
                Subscription.deleteOne({ _id: sub._id });
                console.log('Suscripción eliminada (expirada):', sub.endpoint);
              }
            })
          )
        ]);
      }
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

// Cancelar órdenes no confirmadas
export const cancelUnconfirmedOrders = async () => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const thresholdTime = new Date(Date.now() - 10 * 60 * 1000);

    const unconfirmedOrders = await orderModel.find({
      order_confirmation: null,
      status: 'pending',
      created_at: { $lt: thresholdTime }
    }).session(session);

    if (unconfirmedOrders.length === 0) {
      await session.commitTransaction();
      return { modifiedCount: 0 };
    }

    for (const order of unconfirmedOrders) {
      for (const item of order.items) {
        await foodModel.findByIdAndUpdate(
          item.food_id,
          { $inc: { daily_quantity: item.quantity } },
          { session }
        );
      }

      order.status = 'cancelled';
      order.cancel_reason = 'No confirmada dentro de los 10 minutos';
      order.updated_at = new Date();
      await order.save({ session });

      const populatedOrder = await orderModel.findById(order._id)
        .populate('user_id', 'full_name email role')
        .populate('cafeteria_id', 'name owner_id')
        .populate('items.food_id', 'name price extra_price extras')
        .session(session)
        .lean();

      const owner = await userModel.findById(populatedOrder.cafeteria_id.owner_id).session(session);
      const cafeteriaEmail = owner?.email;

      const itemsHtml = populatedOrder.items.map(item => `
        <li style="margin-bottom: 10px;">
          <strong>${item.food_id?.name || 'Producto eliminado'}</strong><br>
          Cantidad: ${item.quantity} | Precio unitario: C$${item.price.toFixed(2)}<br>
          ${item.bastimento ? `Bastimento: ${item.bastimento} (+C$${item.additional_price.toFixed(2)})<br>` : ''}
          ${item.selected_extras?.length > 0 ? `Extras: ${item.selected_extras.map(e => `${e.name} (+C$${e.price.toFixed(2)})`).join(', ')}<br>` : ''}
          Instrucciones: ${item.special_instructions || 'Ninguna'}
        </li>
      `).join('');

      const userMailOptions = {
        from: `"FASTY - Notificaciones" <${process.env.EMAIL_USER}>`,
        to: populatedOrder.user_id.email,
        subject: `❌ Pedido cancelado automáticamente - Código ${populatedOrder.confirmation_code}`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 700px; background-color: #fff3f3; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
            <h2 style="color: #e74c3c;">Tu pedido ha sido cancelado automáticamente</h2>
            <p>Hola <strong>${populatedOrder.user_id.full_name}</strong>,</p>
            <p>Lamentamos informarte que tu pedido en <strong>${populatedOrder.cafeteria_id.name}</strong> ha sido cancelado porque no fue confirmado a tiempo.</p>
            <div style="background-color: #fce4e4; padding: 15px; border-radius: 6px; margin: 15px 0;">
              <p><strong>Motivo:</strong> No confirmada dentro de los 10 minutos</p>
              <p><strong>Código del pedido:</strong> ${populatedOrder.confirmation_code}</p>
              <p><strong>Total:</strong> C$${populatedOrder.total_amount.toFixed(2)}</p>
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
        from: `"FASTY - Notificaciones" <${process.env.EMAIL_USER}>`,
        to: cafeteriaEmail,
        subject: `❌ Orden cancelada automáticamente - Código ${populatedOrder.confirmation_code}`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 700px; background-color: #fff3f3; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
            <h2 style="color: #e74c3c;">Orden Cancelada Automáticamente</h2>
            <p>Hola <strong>${populatedOrder.cafeteria_id.name}</strong>,</p>
            <p>La orden con código <strong>${populatedOrder.confirmation_code}</strong> ha sido cancelada automáticamente porque no fue confirmada a tiempo.</p>
            <div style="background-color: #fce4e4; padding: 15px; border-radius: 6px; margin: 15px 0;">
              <p><strong>Motivo:</strong> No confirmada dentro de los 10 minutos</p>
              <p><strong>Cliente:</strong> ${populatedOrder.user_id?.full_name || 'Usuario no disponible'}</p>
              <p><strong>Rol:</strong> ${getRoleDisplayName(populatedOrder.user_id?.role) || 'Desconocido'}</p>
              <p><strong>Código del pedido:</strong> ${populatedOrder.confirmation_code}</p>
              <p><strong>Total:</strong> C$${populatedOrder.total_amount.toFixed(2)}</p>
            </div>
            <h3 style="color: #d63031;">📝 Detalles del pedido cancelado:</h3>
            <ul style="padding-left: 18px;">
              ${itemsHtml}
            </ul>
            <p style="font-size: 0.85em; color: #636e72; margin-top: 30px;">Este correo fue enviado automáticamente por FASTY.</p>
          </div>
        `
      };

      const userPayload = JSON.stringify({
        title: `❌ Pedido cancelado - Código ${populatedOrder.confirmation_code}`,
        body: `Tu pedido en ${populatedOrder.cafeteria_id.name} fue cancelado: No confirmado a tiempo.`,
        url: '/orders'
      });

      const cafeteriaPayload = JSON.stringify({
        title: `❌ Orden cancelada - Código ${populatedOrder.confirmation_code}`,
        body: `La orden no fue confirmada a tiempo.`,
        url: `/cafeteria/${populatedOrder.cafeteria_id._id}/orders`
      });

      const userSubscriptions = await Subscription.find({ user_id: populatedOrder.user_id._id });
      const cafeteriaSubscriptions = await Subscription.find({ user_id: owner._id });

      await Promise.allSettled([
        transporter.sendMail(userMailOptions),
        transporter.sendMail(cafeteriaMailOptions),
        ...userSubscriptions.map(sub =>
          webpush.sendNotification(sub.toObject(), userPayload).catch(err => {
            if (err.statusCode === 410 || err.statusCode === 404) {
              Subscription.deleteOne({ _id: sub._id });
              console.log('Suscripción eliminada (expirada):', sub.endpoint);
            }
          })
        ),
        ...cafeteriaSubscriptions.map(sub =>
          webpush.sendNotification(sub.toObject(), cafeteriaPayload).catch(err => {
            if (err.statusCode === 410 || err.statusCode === 404) {
              Subscription.deleteOne({ _id: sub._id });
              console.log('Suscripción eliminada (expirada):', sub.endpoint);
            }
          })
        )
      ]);
    }

    await session.commitTransaction();
    console.log(`Canceladas ${unconfirmedOrders.length} órdenes no confirmadas`);
    return { modifiedCount: unconfirmedOrders.length };

  } catch (error) {
    await session.abortTransaction();
    console.error('Error cancelando órdenes no confirmadas:', error);
    throw error;
  } finally {
    session.endSession();
  }
};

// Actualizar confirmación de orden
export const updateOrderConfirmation = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { order_id } = req.params;
    const { order_confirmation, reject_reason } = req.body;

    if (!mongoose.Types.ObjectId.isValid(order_id)) {
      await session.abortTransaction();
      return res.status(400).json({ 
        success: false, 
        message: "ID de orden inválido" 
      });
    }

    if (!['accepted', 'rejected'].includes(order_confirmation)) {
      await session.abortTransaction();
      return res.status(400).json({ 
        success: false, 
        message: "Confirmación no válida" 
      });
    }

    if (order_confirmation === 'rejected' && !reject_reason?.trim()) {
      await session.abortTransaction();
      return res.status(400).json({ 
        success: false, 
        message: "Se requiere motivo de rechazo" 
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

    if (order.order_confirmation !== null) {
      await session.abortTransaction();
      return res.status(400).json({ 
        success: false, 
        message: "La orden ya ha sido confirmada o rechazada" 
      });
    }

    let updatedOrder;
    const userSubscriptions = await Subscription.find({ user_id: order.user_id });
    if (order_confirmation === 'accepted') {
      updatedOrder = await orderModel.findByIdAndUpdate(
        order_id,
        {
          order_confirmation: 'accepted',
          status: 'preparing',
          updated_at: Date.now()
        },
        { new: true, session }
      )
      .populate('user_id', 'full_name email role')
      .populate('cafeteria_id', 'name')
      .populate('items.food_id', 'name price extra_price extras')
      .lean();

      const itemsHtml = updatedOrder.items.map(item => `
        <li style="margin-bottom: 10px;">
          <strong>${item.food_id?.name || 'Producto eliminado'}</strong><br>
          Cantidad: ${item.quantity} | Precio unitario: C$${item.price.toFixed(2)}<br>
          ${item.bastimento ? `Bastimento: ${item.bastimento} (+C$${item.additional_price.toFixed(2)})<br>` : ''}
          ${item.selected_extras?.length > 0 ? `Extras: ${item.selected_extras.map(e => `${e.name} (+C$${e.price.toFixed(2)})`).join(', ')}<br>` : ''}
          Instrucciones: ${item.special_instructions || 'Ninguna'}
        </li>
      `).join('');

      const userMailOptions = {
        from: `"FASTY - Notificaciones" <${process.env.EMAIL_USER}>`,
        to: updatedOrder.user_id.email,
        subject: `✅ Pedido aceptado - Código ${updatedOrder.confirmation_code}`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 700px; background-color: #e6ffed; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
            <h2 style="color: #2ecc71;">¡Tu pedido ha sido aceptado!</h2>
            <p>Hola <strong>${updatedOrder.user_id.full_name}</strong>,</p>
            <p>Nos complace informarte que tu pedido en <strong>${updatedOrder.cafeteria_id.name}</strong> ha sido aceptado y se está preparando.</p>
            <div style="background-color: #d4f7e1; padding: 15px; border-radius: 6px; margin: 15px 0;">
              <p><strong>Código del pedido:</strong> ${updatedOrder.confirmation_code}</p>
              <p><strong>Total:</strong> C$${updatedOrder.total_amount.toFixed(2)}</p>
              <p><strong>Hora de recogida:</strong> ${new Date(updatedOrder.pickup_time).toLocaleString()}</p>
            </div>
            <h3 style="color: #27ae60;">📝 Detalles del pedido:</h3>
            <ul style="padding-left: 18px;">
              ${itemsHtml}
            </ul>
            <p style="margin-top: 20px;">¡Gracias por usar FASTY! Esperamos verte pronto.</p>
            <p style="font-size: 0.85em; color: #636e72; margin-top: 30px;">Este correo fue enviado automáticamente por FASTY.</p>
          </div>
        `
      };

      await transporter.sendMail(userMailOptions);

      const payload = JSON.stringify({
        title: `✅ Pedido aceptado - Código ${updatedOrder.confirmation_code}`,
        body: `Tu pedido en ${updatedOrder.cafeteria_id.name} está siendo preparado.`,
        url: '/orders'
      });

      await Promise.allSettled(userSubscriptions.map(sub =>
        webpush.sendNotification(sub.toObject(), payload).catch(err => {
          if (err.statusCode === 410 || err.statusCode === 404) {
            Subscription.deleteOne({ _id: sub._id });
            console.log('Suscripción eliminada (expirada):', sub.endpoint);
          }
        })
      ));
    } else {
      for (const item of order.items) {
        await foodModel.findByIdAndUpdate(
          item.food_id,
          { $inc: { daily_quantity: item.quantity } },
          { session }
        );
      }

      updatedOrder = await orderModel.findByIdAndUpdate(
        order_id,
        {
          order_confirmation: 'rejected',
          status: 'cancelled',
          cancel_reason: reject_reason,
          updated_at: Date.now()
        },
        { new: true, session }
      )
      .populate('user_id', 'full_name email role')
      .populate('cafeteria_id', 'name')
      .populate('items.food_id', 'name price extra_price extras')
      .lean();

      const itemsHtml = updatedOrder.items.map(item => `
        <li style="margin-bottom: 10px;">
          <strong>${item.food_id?.name || 'Producto eliminado'}</strong><br>
          Cantidad: ${item.quantity} | Precio unitario: C$${item.price.toFixed(2)}<br>
          ${item.bastimento ? `Bastimento: ${item.bastimento} (+C$${item.additional_price.toFixed(2)})<br>` : ''}
          ${item.selected_extras?.length > 0 ? `Extras: ${item.selected_extras.map(e => `${e.name} (+C$${e.price.toFixed(2)})`).join(', ')}<br>` : ''}
          Instrucciones: ${item.special_instructions || 'Ninguna'}
        </li>
      `).join('');

      const userMailOptions = {
        from: `"FASTY - Notificaciones" <${process.env.EMAIL_USER}>`,
        to: updatedOrder.user_id.email,
        subject: `❌ Pedido rechazado - Código ${updatedOrder.confirmation_code}`,
        html: `
          <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 700px; background-color: #fff3f3; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
            <h2 style="color: #e74c3c;">Tu pedido ha sido rechazado</h2>
            <p>Hola <strong>${updatedOrder.user_id.full_name}</strong>,</p>
            <p>Lamentamos informarte que tu pedido en <strong>${updatedOrder.cafeteria_id.name}</strong> ha sido rechazado.</p>
            <div style="background-color: #fce4e4; padding: 15px; border-radius: 6px; margin: 15px 0;">
              <p><strong>Motivo:</strong> ${reject_reason}</p>
              <p><strong>Código del pedido:</strong> ${updatedOrder.confirmation_code}</p>
              <p><strong>Total:</strong> C$${updatedOrder.total_amount.toFixed(2)}</p>
            </div>
            <h3 style="color: #d63031;">📝 Detalles del pedido rechazado:</h3>
            <ul style="padding-left: 18px;">
              ${itemsHtml}
            </ul>
            <p style="margin-top: 20px;">Puedes realizar un nuevo pedido desde la plataforma cuando desees.</p>
            <p style="font-size: 0.85em; color: #636e72; margin-top: 30px;">Este correo fue enviado automáticamente por FASTY.</p>
          </div>
        `
      };

      await transporter.sendMail(userMailOptions);

      const payload = JSON.stringify({
        title: `❌ Pedido rechazado - Código ${updatedOrder.confirmation_code}`,
        body: `Tu pedido en ${updatedOrder.cafeteria_id.name} fue rechazado: ${reject_reason}`,
        url: '/orders'
      });

      await Promise.allSettled(userSubscriptions.map(sub =>
        webpush.sendNotification(sub.toObject(), payload).catch(err => {
          if (err.statusCode === 410 || err.statusCode === 404) {
            Subscription.deleteOne({ _id: sub._id });
            console.log('Suscripción eliminada (expirada):', sub.endpoint);
          }
        })
      ));
    }

    await session.commitTransaction();

    res.json({
      success: true,
      message: `Orden ${order_confirmation === 'accepted' ? 'aceptada' : 'rechazada'}`,
      data: updatedOrder
    });

  } catch (error) {
    await session.abortTransaction();
    console.error('Error en updateOrderConfirmation:', error);
    res.status(500).json({
      success: false,
      message: "Error al actualizar confirmación de orden",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  } finally {
    session.endSession();
  }
};

// Cancelar la orden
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
    if (order.status === 'completed' || order.status === 'delivered') {
      await session.abortTransaction();
      return res.status(400).json({ 
        success: false, 
        message: "No se puede cancelar una orden completada o entregada" 
      });
    }

    const cafeteria = await cafeteriaModel.findById(order.cafeteria_id).session(session);
    if (!cafeteria) {
      await session.abortTransaction();
      throw new Error('Cafeteria not found');
    }
    const owner = await userModel.findById(cafeteria.owner_id).session(session);
    if (!owner || !owner.email) {
      await session.abortTransaction();
      throw new Error('Cafeteria owner email not found');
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
      select: 'name price extra_price extras',
      model: 'food'
    })
    .lean();

    await session.commitTransaction();

    const itemsHtml = updatedOrder.items.map(item => `
      <li style="margin-bottom: 10px;">
        <strong>${item.food_id?.name || 'Producto eliminado'}</strong><br>
        Cantidad: ${item.quantity} | Precio unitario: C$${item.price.toFixed(2)}<br>
        ${item.bastimento ? `Bastimento: ${item.bastimento} (+C$${item.additional_price.toFixed(2)})<br>` : ''}
        ${item.selected_extras?.length > 0 ? `Extras: ${item.selected_extras.map(e => `${e.name} (+C$${e.price.toFixed(2)})`).join(', ')}<br>` : ''}
        Instrucciones: ${item.special_instructions || 'Ninguna'}
      </li>
    `).join('');

    const userMailOptions = {
      from: `"FASTY - Notificaciones" <${process.env.EMAIL_USER}>`,
      to: updatedOrder.user_id.email,
      subject: `❌ Pedido cancelado - Código ${updatedOrder.confirmation_code}`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 700px; background-color: #fff3f3; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
          <h2 style="color: #e74c3c;">Haz cancelado tu pedido</h2>
          <p>Hola <strong>${updatedOrder.user_id.full_name}</strong>,</p>
          <p>Se te notifica que haz cancelado tu pedido en <strong>${updatedOrder.cafeteria_id.name}</strong> La orden fue cancelada exitosamente.</p>
          <div style="background-color: #fce4e4; padding: 15px; border-radius: 6px; margin: 15px 0;">
            <p><strong>Motivo:</strong> ${cancel_reason}</p>
            <p><strong>Código del pedido:</strong> ${updatedOrder.confirmation_code}</p>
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
      from: `"FASTY - Notificaciones" <${process.env.EMAIL_USER}>`,
      to: cafeteriaEmail,
      subject: `❌ Orden cancelada - Código ${updatedOrder.confirmation_code}`,
      html: `
        <div style="font-family: Arial, sans-serif; padding: 24px; max-width: 700px; background-color: #fff3f3; border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
          <h2 style="color: #e74c3c;">Orden Cancelada</h2>
          <p>Hola <strong>${updatedOrder.cafeteria_id.name}</strong>,</p>
          <p>La orden con código <strong>${updatedOrder.confirmation_code}</strong> ha sido cancelada por el usuario.</p>
          <div style="background-color: #fce4e4; padding: 15px; border-radius: 6px; margin: 15px 0;">
            <p><strong>Motivo:</strong> ${cancel_reason}</p>
            <p><strong>Cliente:</strong> ${updatedOrder.user_id?.full_name || 'Usuario no disponible'}</p>
            <p><strong>Rol:</strong> ${getRoleDisplayName(updatedOrder.user_id?.role) || 'Desconocido'}</p>
            <p><strong>Código del pedido:</strong> ${updatedOrder.confirmation_code}</p>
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

    const userPayload = JSON.stringify({
      title: `❌ Pedido cancelado - Código ${updatedOrder.confirmation_code}`,
      body: `Tu pedido en ${updatedOrder.cafeteria_id.name} fue cancelado: ${cancel_reason}`,
      url: '/orders'
    });

    const cafeteriaPayload = JSON.stringify({
      title: `❌ Orden cancelada - Código ${updatedOrder.confirmation_code}`,
      body: `El usuario canceló la orden: ${cancel_reason}`,
      url: `/cafeteria/${updatedOrder.cafeteria_id._id}/orders`
    });

    const userSubscriptions = await Subscription.find({ user_id: updatedOrder.user_id._id });
    const cafeteriaSubscriptions = await Subscription.find({ user_id: owner._id });

    await Promise.allSettled([
      transporter.sendMail(userMailOptions),
      transporter.sendMail(cafeteriaMailOptions),
      ...userSubscriptions.map(sub =>
        webpush.sendNotification(sub.toObject(), userPayload).catch(err => {
          if (err.statusCode === 410 || err.statusCode === 404) {
            Subscription.deleteOne({ _id: sub._id });
            console.log('Suscripción eliminada (expirada):', sub.endpoint);
          }
        })
      ),
      ...cafeteriaSubscriptions.map(sub =>
        webpush.sendNotification(sub.toObject(), cafeteriaPayload).catch(err => {
          if (err.statusCode === 410 || err.statusCode === 404) {
            Subscription.deleteOne({ _id: sub._id });
            console.log('Suscripción eliminada (expirada):', sub.endpoint);
          }
        })
      )
    ]);

    res.json({
      success: true,
      message: "Orden cancelada exitosamente",
      data: updatedOrder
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