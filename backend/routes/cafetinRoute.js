import express from "express";
import { addCafetin, listCafetin, removeCafetin, updateCafetin, getCafetinByOwner, getCafetin, updatePricePacking } from "../controllers/cafetinController.js";
import multer from 'multer';

// Use memory storage instead of disk storage
const upload = multer({ storage: multer.memoryStorage() });

const cafetinRouter = express.Router();

// Solo para el archivo 'logo'
const logoUpload = upload.single('logo');

cafetinRouter.post("/add", logoUpload, addCafetin);
cafetinRouter.get("/list", listCafetin);
cafetinRouter.post("/remove", removeCafetin);
cafetinRouter.put("/update/:id", upload.single("logo"), updateCafetin);
cafetinRouter.get("/by-owner/:owner_id", getCafetinByOwner);
cafetinRouter.get("/:id", getCafetin); // Added route for fetching cafeteria by ID
cafetinRouter.put('/cafetin/:id/price-packing', updatePricePacking);

export default cafetinRouter;