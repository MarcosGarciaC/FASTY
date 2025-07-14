import express from 'express';
import { 
  loginCollaborator, 
  registerCafeteriaEmployee, 
  updatePassword, 
  getCafeteriaWorkers,
  deactivateCollaborator
} from '../controllers/collaboratorController.js';

const collaboratorRouter = express.Router();

// Rutas para los colaboradores
collaboratorRouter.post("/login", loginCollaborator);
collaboratorRouter.post("/register", registerCafeteriaEmployee);
collaboratorRouter.patch("/password", updatePassword);
collaboratorRouter.get("/cafeteria/:cafetin_id", getCafeteriaWorkers);
collaboratorRouter.patch("/deactivate/:collaborator_id", deactivateCollaborator);

export default collaboratorRouter;