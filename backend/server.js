import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import foodRouter from "./routes/foodRoute.js";
import userRouter from "./routes/userRoute.js";
import orderRouter from "./routes/orderRoute.js";
import cafetinRouter from "./routes/cafetinRoute.js";
import collaboratorRouter from "./routes/collaboratorRoute.js";
import subscriptionRoute from "./routes/subscriptionRoute.js"; // 👈 Importamos las rutas de suscripción
import dotenv from "dotenv";
import path from "path";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 4000;
const __dirname = path.resolve();

// Middlewares
app.use(express.json());
app.use(cors());

// API endpoints
app.use("/api/food", foodRouter);
app.use("/images", express.static("uploads"));
app.use("/api/user", userRouter);
app.use("/api/cafetin", cafetinRouter);
app.use("/api/order", orderRouter);
app.use("/api/collaborators", collaboratorRouter);
app.use("/api/subscription", subscriptionRoute); // 👈 aquí montamos las rutas de suscripción

// Ruta base
app.get("/", (req, res) => {
  res.send("API Working");
});

// MongoDB Connection
mongoose
  .connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log("✅ Conectado a MongoDB"))
  .catch((error) => console.error("❌ Error de conexión:", error));

// Server listen
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
