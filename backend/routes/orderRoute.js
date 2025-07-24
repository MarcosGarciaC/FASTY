import express from 'express';
import { 
  createOrder, 
  getOrdersByCafeteria, 
  updateOrderStatus, 
  getOrderDetails,
  getOrdersByUser,
  cancelOrder
} from '../controllers/orderController.js';

const orderRouter = express.Router();

// Rutas para las órdenes
orderRouter.post("/create", createOrder);
orderRouter.get("/cafeteria/:cafeteria_id", getOrdersByCafeteria);
orderRouter.patch("/:order_id/status", updateOrderStatus);
orderRouter.get("/:order_id", getOrderDetails);
// orderRouter.post("/user", getOrdersByUser);
orderRouter.get('/user/:id', getOrdersByUser);
orderRouter.patch("/:order_id/cancel",cancelOrder);
export default orderRouter;