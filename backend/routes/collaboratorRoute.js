import express from 'express';
import { 
  loginCollaborator, 
  registerCafeteriaEmployee, 
  updatePassword, 
  getCafeteriaWorkers 
} from '../controllers/collaboratorController.js';

const collaboratorRouter = express.Router();

// Rutas para los colaboradores
collaboratorRouter.post("/login", loginCollaborator);
collaboratorRouter.post("/register", registerCafeteriaEmployee);
collaboratorRouter.patch("/password", updatePassword);
collaboratorRouter.get("/cafeteria/:cafetin_id", getCafeteriaWorkers);

export default collaboratorRouter;