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

// Helper: Enviar email de confirmación
const sendOrderConfirmation = async (order) => {
  try {
    const [cafeteria, user] = await Promise.all([
      cafeteriaModel.findById(order.cafeteria_id),
      userModel.findById(order.user_id)
    ]);

    if (!cafeteria || !user) {
      throw new Error('Datos incompletos para enviar correo');
    }

    const mailOptions = {
      from: `"Sistema de Pedidos" <${process.env.EMAIL_FROM}>`,
      to: user.email,
      subject: `Confirmación de Pedido #${order.confirmation_code}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px;">
          <h2 style="color: #2c3e50;">¡Pedido Confirmado!</h2>
          <p>Hola ${user.full_name},</p>
          <p>Tu pedido en <strong>${cafeteria.name}</strong> ha sido recibido.</p>
          
          <div style="background-color: #f8f9fa; padding: 15px; border-radius: 8px; margin: 15px 0;">
            <h3 style="margin-top: 0;">Detalles del Pedido</h3>
            <p><strong>Código:</strong> ${order.confirmation_code}</p>
            <p><strong>Hora de Recogida:</strong> ${order.pickup_time.toLocaleString('es-ES')}</p>
            <p><strong>Total:</strong> C$${order.total_amount.toFixed(2)}</p>
          </div>
          
          <p style="text-align: center;">
            <a href="${process.env.FRONTEND_URL}/orders/${order._id}" 
               style="background-color: #3498db; color: white; padding: 10px 15px; text-decoration: none; border-radius: 5px;">
              Ver Detalles
            </a>
          </p>
        </div>
      `
    };

    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error('Error enviando email de confirmación:', error);
  }
};

// Crear nueva orden
export const createOrder = async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { items, user_id, cafeteria_id, pickup_time, payment_method } = req.body;

    // Validación básica
    if (!items || !Array.isArray(items) || items.length === 0) {
      await session.abortTransaction();
      return res.status(400).json({ success: false, message: "Items no válidos" });
    }

    // Verificar existencia de usuario y cafetería
    const [userExists, cafeteriaExists] = await Promise.all([
      userModel.exists({ _id: user_id }).session(session),
      cafeteriaModel.exists({ _id: cafeteria_id }).session(session)
    ]);

    if (!userExists || !cafeteriaExists) {
      await session.abortTransaction();
      return res.status(404).json({ 
        success: false, 
        message: "Usuario o cafetería no encontrados" 
      });
    }

    // Validar productos y disponibilidad
    let totalAmount = 0;
    const validatedItems = [];

    for (const item of items) {
      const product = await foodModel.findById(item.food_id).session(session);
      
      if (!product || !product.is_available) {
        await session.abortTransaction();
        return res.status(400).json({
          success: false,
          message: `Producto ${product?.name || item.food_id} no disponible`
        });
      }

      if (product.daily_quantity < item.quantity) {
        await session.abortTransaction();
        return res.status(400).json({
          success: false,
          message: `Stock insuficiente para ${product.name} (Disponible: ${product.daily_quantity})`
        });
      }

      totalAmount += product.price * item.quantity;
      validatedItems.push({
        food_id: product._id,
        quantity: item.quantity,
        price: product.price,
        special_instructions: item.special_instructions || ''
      });

      // Actualizar stock
      product.daily_quantity -= item.quantity;
      await product.save({ session });
    }

    // Crear la orden
    const newOrder = new orderModel({
      user_id,
      cafeteria_id,
      items: validatedItems,
      total_amount: totalAmount,
      pickup_time: new Date(pickup_time),
      payment_method,
      confirmation_code: `ORD-${Date.now().toString(36).toUpperCase()}`,
      status: 'pending'
    });

    const savedOrder = await newOrder.save({ session });

    await session.commitTransaction();
    
    // Enviar notificación (sin esperar)
    sendOrderConfirmation(savedOrder);

    // Obtener orden poblada para respuesta
    const populatedOrder = await orderModel.findById(savedOrder._id)
      .populate({
        path: 'user_id',
        select: 'full_name email role phone profile_image',
        model: userModel
      })
      .populate('cafeteria_id', 'name')
      .populate('items.food_id', 'name price')
      .lean();

    res.status(201).json({
      success: true,
      message: "Orden creada exitosamente",
      data: {
        ...populatedOrder,
        user_data: {
          ...populatedOrder.user_id,
          role_display: getRoleDisplayName(populatedOrder.user_id.role)
        }
      }
    });

  } catch (error) {
    await session.abortTransaction();
    console.error('Error en createOrder:', error);
    res.status(500).json({
      success: false,
      message: "Error al crear orden",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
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

// Obtener órdenes de un usuario específico
export const getOrdersByUser = async (req, res) => {
  try {
    const { user_id } = req.params;
    const { limit = 10, page = 1, status } = req.query;

    if (!mongoose.Types.ObjectId.isValid(user_id)) {
      return res.status(400).json({ 
        success: false, 
        message: "ID de usuario inválido" 
      });
    }

    // Construir query
    const query = { user_id };
    if (status && ['pending', 'completed', 'cancelled'].includes(status)) {
      query.status = status;
    }

    // Opciones de paginación
    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: { created_at: -1 },
      populate: [
        {
          path: 'cafeteria_id',
          select: 'name location',
          model: 'cafetin'
        },
        {
          path: 'items.food_id',
          select: 'name price',
          model: 'food'
        }
      ],
      lean: true
    };

    const result = await orderModel.paginate(query, options);

    // Procesar resultados
    const processedDocs = result.docs.map(order => ({
      ...order,
      cafeteria_name: order.cafeteria_id?.name || 'Cafetería no disponible',
      items: order.items.map(item => ({
        ...item,
        food_name: item.food_id?.name || 'Producto no disponible',
        total: item.quantity * (item.food_id?.price || 0)
      }))
    }));

    res.json({
      success: true,
      data: {
        ...result,
        docs: processedDocs
      }
    });

  } catch (error) {
    console.error('Error en getOrdersByUser:', error);
    res.status(500).json({
      success: false,
      message: "Error al obtener órdenes del usuario",
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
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