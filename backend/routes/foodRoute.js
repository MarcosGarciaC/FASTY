import express from 'express';
import { addFood, listFood, removeFood, listFoodByCafeteriaId, updateFood, listDiscountedFood, updateFoodDiscount, listAllDiscounts, getFoodsByCafeteria } from '../controllers/foodController.js';
import multer from 'multer';

// Use memory storage instead of disk storage
const upload = multer({ storage: multer.memoryStorage() });

const foodRouter = express.Router();

foodRouter.post("/add", upload.single("image"), addFood);
foodRouter.get("/list", listFood);
foodRouter.post("/remove", removeFood);
foodRouter.get("/list/by-cafeteria/:cafeteria_id", listFoodByCafeteriaId);
foodRouter.put("/update", upload.single("image"), updateFood);
foodRouter.get("/discounted/:cafeteria_id", listDiscountedFood);
foodRouter.put("/update-discount", updateFoodDiscount);
foodRouter.get("/discounts/:cafeteria_id", listAllDiscounts);
// Obtener comidas por cafetería
router.get('/', getFoodsByCafeteria);

export default foodRouter;