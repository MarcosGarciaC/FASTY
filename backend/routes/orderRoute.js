import express from 'express';
import { 
  createOrder, 
  getOrdersByCafeteria, 
  updateOrderStatus, 
  getOrderDetails,
  getOrdersByUser,
  cancelOrder,
  updateOrderConfirmation // Nuevo controlador agregado
} from '../controllers/orderController.js';

const orderRouter = express.Router();

// Rutas para las órdenes
orderRouter.post("/create", createOrder);
orderRouter.get("/cafeteria/:cafeteria_id", getOrdersByCafeteria);
orderRouter.patch("/:order_id/status", updateOrderStatus);
orderRouter.get("/:order_id", getOrderDetails);
orderRouter.post("/user", getOrdersByUser);
orderRouter.patch("/:order_id/cancel", cancelOrder);
orderRouter.patch("/:order_id/confirmation", updateOrderConfirmation); // Nueva ruta para actualizar order_confirmation

export default orderRouter;