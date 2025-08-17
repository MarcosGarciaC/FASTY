import express from 'express'
import cors from 'cors'
import { connectDB } from './config/db.js'
import foodRouter from './routes/foodRoute.js'
import userRouter from './routes/userRoute.js'
import cafetinRouter from './routes/cafetinRoute.js'
import 'dotenv/config'
import orderRouter from './routes/orderRoute.js'
import collaboratorRouter from './routes/collaboratorRoute.js'
import webpush from 'web-push';

//app config 
const app = express()
const port = process.env.PORT || 4000;

//middleware
app.use(express.json())
app.use(cors())

// db connection
connectDB();

// api endpoints
app.use("/api/food", foodRouter)
app.use("/images",express.static('uploads'))
app.use("/api/user", userRouter)
app.use("/api/cafetin", cafetinRouter)
app.use("/api/order", orderRouter)
app.use("/api/collaborators", collaboratorRouter)
app.get("/", (req, res)=>{
  res.send("API Working")
})

app.listen(port,()=>{
  console.log(`Server started on http://localhost:${port}`)
})

webpush.setVapidDetails(
  "mailto:tuemail@ejemplo.com",
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

let subscriptions = []; // en memoria, lo ideal es guardarlo en MongoDB

app.post("/api/subscribe", (req, res) => {
  const subscription = req.body;
  subscriptions.push(subscription);
  console.log("Nueva suscripción:", subscription);
  res.status(201).json({ message: "Suscripción guardada" });
});


app.post("/api/notify", async (req, res) => {
  const { title, message } = req.body;

  const payload = JSON.stringify({
    title,
    message
  });

  try {
    for (const sub of subscriptions) {
      await webpush.sendNotification(sub, payload);
    }
    res.json({ success: true, message: "Notificaciones enviadas" });
  } catch (error) {
    console.error("Error enviando notificación:", error);
    res.status(500).json({ error });
  }
});


//mongodb+srv://mimamameama:<db_password>@fastysserver.3roekkm.mongodb.net/?