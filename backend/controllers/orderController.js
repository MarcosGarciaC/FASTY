import orderModel from "../models/orderModel.js";
import cafeteriaModel from "../models/cafetinModel.js";
import userModel from "../models/userModel.js";
import nodemailer from 'nodemailer';
import foodModel from "../models/foodModel.js";

// Configuración para enviar correo de confirmación de orden
const sendOrderConfirmationEmail = async (order, cafeteriaId) => {
  try {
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

    // Obtener el nombre completo del comprador
    const buyer = await userModel.findById(order.user_id);
    const buyerFullName = buyer && buyer.full_name ? buyer.full_name : 'Cliente desconocido';

    // Obtener los detalles de los ítems con populate
    const populatedOrder = await orderModel.findById(order._id)
      .populate('items.food_id', 'name price');
    if (!populatedOrder) {
      throw new Error('Order not found');
    }

    // Formatear los ítems para el correo
    const itemsHtml = populatedOrder.items.map(item => `
      <tr style="border-bottom: 1px solid #e0e0e0;">
        <td style="padding: 8px; font-size: 14px;">${item.food_id ? item.food_id.name : 'Item no encontrado'}</td>
        <td style="padding: 8px; font-size: 14px; text-align: center;">${item.quantity}</td>
        <td style="padding: 8px; font-size: 14px; text-align: right;">C$${item.price.toFixed(2)}</td>
        <td style="padding: 8px; font-size: 14px;">${item.special_instructions || 'Ninguna'}</td>
      </tr>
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
      subject: 'Nueva Orden',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 20px auto; background-color: #ffffff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px;">
          <h1 style="color: #BA0505; font-size: 22px; text-align: left; margin-bottom: 20px;">Nueva Orden para ${cafeteria.name}</h1>
          <p style="color: #333333; font-size: 14px; line-height: 1.5;">Se ha recibido una nueva orden. A continuación, los detalles:</p>
          
          <div style="background-color: #f8f8f8; padding: 15px; border-radius: 6px; margin: 15px 0;">
            <h2 style="font-size: 16px; color: #333333; margin: 0 0 10px 0;">Detalles de la Orden</h2>
            <table style="width: 100%; font-size: 14px; color: #333333;">
              <tr>
                <td style="padding: 5px 0; font-weight: bold;">Comprador:</td>
                <td style="padding: 5px 0;">${buyerFullName}</td>
              </tr>
              <tr>
                <td style="padding: 5px 0; font-weight: bold;">Código de Confirmación:</td>
                <td style="padding: 5px 0;">${order.confirmation_code}</td>
              </tr>
              <tr>
                <td style="padding: 5px 0; font-weight: bold;">Total:</td>
                <td style="padding: 5px 0;">C$${order.total_amount.toFixed(2)}</td>
              </tr>
              <tr>
                <td style="padding: 5px 0; font-weight: bold;">Hora de Recogida:</td>
                <td style="padding: 5px 0;">${new Date(order.pickup_time).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' })}</td>
              </tr>
              <tr>
                <td style="padding: 5px 0; font-weight: bold;">Método de Pago:</td>
                <td style="padding: 5px 0;">${order.payment_method}</td>
              </tr>
            </table>
          </div>

          <div style="margin: 15px 0;">
            <h2 style="font-size: 16px; color: #333333; margin: 0 0 10px 0;">Ítems de la Orden</h2>
            <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #333333;">
              <thead>
                <tr style="background-color:rgb(83, 0, 0); color: #ffffff;">
                  <th style="padding: 8px; text-align: left; font-weight: bold;">Ítem</th>
                  <th style="padding: 8px; text-align: center; font-weight: bold;">Cantidad</th>
                  <th style="padding: 8px; text-align: right; font-weight: bold;">Precio</th>
                  <th style="padding: 8px; text-align: left; font-weight: bold;">Instrucciones</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
            </table>
          </div>

          <p style="color: #333333; font-size: 14px; text-align: center; margin: 20px 0 0 0;">Por favor, prepare el pedido para la hora indicada.</p>
          <p style="color: #666666; font-size: 12px; text-align: center; margin: 10px 0 0 0;">© ${new Date().getFullYear()} FASTY. Todos los derechos reservados.</p>
        </div>
      `
    };

    // Enviar correo a la cafetería
    await transporter.sendMail(cafeteriaMailOptions);
  } catch (error) {
    console.error('Error sending confirmation email:', error);
    throw error;
  }
};

// Configuración para enviar correo de notificación de cancelación
const sendCancellationEmail = async (order) => {
  try {
    // Obtener el usuario (estudiante)
    const user = await userModel.findById(order.user_id);
    if (!user || !user.email) {
      throw new Error('User email not found');
    }
    const userEmail = user.email;

    // Obtener la cafetería
    const cafeteria = await cafeteriaModel.findById(order.cafeteria_id);
    if (!cafeteria) {
      throw new Error('Cafeteria not found');
    }

    // Obtener los detalles de los ítems con populate
    const populatedOrder = await orderModel.findById(order._id)
      .populate('items.food_id', 'name price');
    if (!populatedOrder) {
      throw new Error('Order not found');
    }

    // Formatear los ítems para el correo
    const itemsHtml = populatedOrder.items.map(item => `
      <tr style="border-bottom: 1px solid #e0e0e0;">
        <td style="padding: 8px; font-size: 14px;">${item.food_id ? item.food_id.name : 'Item no encontrado'}</td>
        <td style="padding: 8px; font-size: 14px; text-align: center;">${item.quantity}</td>
        <td style="padding: 8px; font-size: 14px; text-align: right;">C$${item.price.toFixed(2)}</td>
        <td style="padding: 8px; font-size: 14px;">${item.special_instructions || 'Ninguna'}</td>
      </tr>
    `).join('');

    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS
      }
    });

    // Correo para el estudiante
    const userMailOptions = {
      from: '"FASTY" <no-reply@fasty.com>',
      to: userEmail,
      subject: 'Notificación de Cancelación de Orden',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 20px auto; background-color: #ffffff; border: 1px solid #e0e0e0; border-radius: 8px; padding: 20px;">
          <h1 style="color: #BA0505; font-size: 22px; text-align: left; margin-bottom: 20px;">Orden Cancelada</h1>
          <p style="color: #333333; font-size: 14px; line-height: 1.5;">Estimado/a ${user.full_name || 'Cliente'},</p>
          <p style="color: #333333; font-size: 14px; line-height: 1.5;">Lamentamos informarte que tu orden con el código <strong>${order.confirmation_code}</strong> en ${cafeteria.name} ha sido cancelada y eliminada de nuestro sistema.</p>
          
          <div style="background-color: #f8f8f8; padding: 15px; border-radius: 6px; margin: 15px 0;">
            <h2 style="font-size: 16px; color: #333333; margin: 0 0 10px 0;">Detalles de la Orden</h2>
            <table style="width: 100%; font-size: 14px; color: #333333;">
              <tr>
                <td style="padding: 5px 0; font-weight: bold;">Código de Confirmación:</td>
                <td style="padding: 5px 0;">${order.confirmation_code}</td>
              </tr>
              <tr>
                <td style="padding: 5px 0; font-weight: bold;">Total:</td>
                <td style="padding: 5px 0;">C$${order.total_amount.toFixed(2)}</td>
              </tr>
              <tr>
                <td style="padding: 5px 0; font-weight: bold;">Hora de Recogida:</td>
                <td style="padding: 5px 0;">${new Date(order.pickup_time).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' })}</td>
              </tr>
              <tr>
                <td style="padding: 5px 0; font-weight: bold;">Método de Pago:</td>
                <td style="padding: 5px 0;">${order.payment_method}</td>
              </tr>
            </table>
          </div>

          <div style="margin: 15px 0;">
            <h2 style="font-size: 16px; color: #333333; margin: 0 0 10px 0;">Ítems de la Orden</h2>
            <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #333333;">
              <thead>
                <tr style="background-color: rgb(83, 0, 0); color: #ffffff;">
                  <th style="padding: 8px; text-align: left; font-weight: bold;">Ítem</th>
                  <th style="padding: 8px; text-align: center; font-weight: bold;">Cantidad</th>
                  <th style="padding: 8px; text-align: right; font-weight: bold;">Precio</th>
                  <th style="padding: 8px; text-align: left; font-weight: bold;">Instrucciones</th>
                </tr>
              </thead>
              <tbody>
                ${itemsHtml}
              </tbody>
            </table>
          </div>

          <p style="color: #333333; font-size: 14px; line-height: 1.5;">Si tienes alguna pregunta, contáctanos en soporte@fasty.com.</p>
          <p style="color: #666666; font-size: 12px; text-align: center; margin: 10px 0 0 0;">© ${new Date().getFullYear()} FASTY. Todos los derechos reservados.</p>
        </div>
      `
    };

    // Enviar correo al estudiante
    await transporter.sendMail(userMailOptions);
  } catch (error) {
    console.error('Error sending cancellation email:', error);
    // No throw error to allow deletion to proceed
  }
};

const createOrder = async (req, res) => {
  try {
    const items = req.body.items;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: "Items are required" });
    }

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
      payment_method: req.body.payment_method || 'cash',
      confirmation_code: req.body.confirmation_code,
      rating: req.body.rating || 0,
      feedback: req.body.feedback || ''
    });

    await order.save();

    // Descontar cantidades del inventario
    for (const item of items) {
      await foodModel.findByIdAndUpdate(
        item.food_id,
        { $inc: { daily_quantity: -item.quantity } }
      );
    }

    // Enviar correo de confirmación
    await sendOrderConfirmationEmail(order, req.body.cafeteria_id);

    res.json({ success: true, message: "Orden creada correctamente", data: order });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ success: false, message: `Error al crear la orden: ${error.message}` });
  }
};

// Obtener todas las órdenes filtradas por cafeteria_id
const getOrdersByCafeteria = async (req, res) => {
  try {
    const { cafeteria_id } = req.params;
    if (!cafeteria_id) {
      return res.status(400).json({ success: false, message: "cafeteria_id is required" });
    }

    // Debug: Log cafeteria_id
    console.log(`Fetching orders for cafeteria_id: ${cafeteria_id}`);

    // Update orders with expired pickup_time to cancelled
    const updatedResult = await orderModel.updateMany(
      {
        cafeteria_id,
        status: { $nin: ['completed', 'cancelled'] },
        pickup_time: { $lt: new Date() }
      },
      { $set: { status: 'cancelled', updated_at: new Date() } }
    );
    console.log(`Updated ${updatedResult.modifiedCount} orders to cancelled`);

    // Fetch cancelled orders before deletion for debugging
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const cancelledOrders = await orderModel.find({
      cafeteria_id,
      status: 'cancelled',
      updated_at: { $lt: fiveMinutesAgo }
    });
    console.log(`Found ${cancelledOrders.length} cancelled orders to delete:`, cancelledOrders.map(o => o._id));

    // Delete cancelled orders older than 5 minutes
    for (const order of cancelledOrders) {
      await sendCancellationEmail(order);
      await orderModel.deleteOne({ _id: order._id });
      console.log(`Deleted order: ${order._id}`);
    }

    // Fetch all orders for the cafeteria
    const orders = await orderModel.find({ cafeteria_id })
      .populate({
        path: 'user_id',
        select: 'full_name email',
        options: { lean: true }
      })
      .populate({
        path: 'cafeteria_id',
        select: 'name',
        options: { lean: true }
      })
      .populate({
        path: 'items.food_id',
        select: 'name price',
        options: { lean: true }
      })
      .lean();

    console.log(`Returning ${orders.length} orders for cafeteria_id: ${cafeteria_id}`);

    res.json({ success: true, data: orders });
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ success: false, message: `Error fetching orders: ${error.message}` });
  }
};

// Actualizar el estado de una orden
const updateOrderStatus = async (req, res) => {
  try {
    const { order_id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'confirmed', 'preparing', 'ready', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, message: "Invalid status value" });
    }

    const order = await orderModel.findById(order_id);
    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    // Prevent changing completed order to pending if pickup_time has expired
    if (order.status === 'completed' && status === 'pending') {
      const pickupTime = new Date(order.pickup_time);
      const now = new Date();
      if (pickupTime < now) {
        return res.status(400).json({
          success: false,
          message: "No se puede cambiar una orden completada a pendiente después de que el tiempo de recogida ha expirado."
        });
      }
    }

    const updatedOrder = await orderModel.findByIdAndUpdate(
      order_id,
      { status, updated_at: new Date() },
      { new: true }
    );

    if (!updatedOrder) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    // Send cancellation email if status changed to cancelled
    if (status === 'cancelled') {
      await sendCancellationEmail(updatedOrder);
    }

    res.json({ success: true, message: "Order status updated", data: updatedOrder });
  } catch (error) {
    console.error('Error updating order status:', error);
    res.status(500).json({ success: false, message: "Error updating order status" });
  }
};

// Obtener detalles de una orden específica
const getOrderDetails = async (req, res) => {
  try {
    const { order_id } = req.params;
    const order = await orderModel.findById(order_id)
      .populate({
        path: 'user_id',
        select: 'full_name email',
        options: { lean: true }
      })
      .populate({
        path: 'cafeteria_id',
        select: 'name',
        options: { lean: true }
      })
      .populate({
        path: 'items.food_id',
        select: 'name price description',
        options: { lean: true }
      })
      .lean();

    if (!order) {
      return res.status(404).json({ success: false, message: "Order not found" });
    }

    res.json({ success: true, data: order });
  } catch (error) {
    console.error('Error fetching order details:', error);
    res.status(500).json({ success: false, message: "Error fetching order details" });
  }
};

// Obtener todas las órdenes de un usuario
const getOrdersByUser = async (req, res) => {
  try {
    const { user_id } = req.body;
    if (!user_id) {
      return res.status(400).json({ success: false, message: "user_id is required" });
    }

    // Debug: Log user_id
    console.log(`Fetching orders for user_id: ${user_id}`);

    // Delete cancelled orders older than 5 minutes
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const cancelledOrders = await orderModel.find({
      user_id,
      status: 'cancelled',
      updated_at: { $lt: fiveMinutesAgo }
    });
    console.log(`Found ${cancelledOrders.length} cancelled orders to delete for user:`, cancelledOrders.map(o => o._id));

    for (const order of cancelledOrders) {
      await sendCancellationEmail(order);
      await orderModel.deleteOne({ _id: order._id });
      console.log(`Deleted order for user: ${order._id}`);
    }

    const orders = await orderModel.find({ user_id })
      .populate({
        path: 'user_id',
        select: 'full_name email',
        options: { lean: true }
      })
      .populate({
        path: 'cafeteria_id',
        select: 'name',
        options: { lean: true }
      })
      .populate({
        path: 'items.food_id',
        select: 'name price',
        options: { lean: true }
      })
      .sort({ created_at: -1 })
      .lean();

    console.log(`Returning ${orders.length} orders for user_id: ${user_id}`);

    res.json({ success: true, data: orders });
  } catch (error) {
    console.error('Error fetching user orders:', error);
    res.status(500).json({ success: false, message: `Error fetching user orders: ${error.message}` });
  }
};

export { createOrder, getOrdersByCafeteria, updateOrderStatus, getOrderDetails, getOrdersByUser };