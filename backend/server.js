import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose'; // Asegúrate de importar mongoose si no está en connectDB
import { connectDB } from './config/db.js';
import foodRouter from './routes/foodRoute.js';
import userRouter from './routes/userRoute.js';
import cafetinRouter from './routes/cafetinRoute.js';
import 'dotenv/config';
import orderRouter from './routes/orderRoute.js';
import collaboratorRouter from './routes/collaboratorRoute.js';
import webpush from 'web-push';

// Configuración de VAPID (muévelo al inicio para que esté disponible antes de las rutas)
webpush.setVapidDetails(
  'mailto:tuemail@ejemplo.com', // Cambia a tu email real
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

// Modelo de Suscripción (lo definimos aquí para simplicidad; puedes moverlo a un archivo models/subscriptionModel.js)
const subscriptionSchema = new mongoose.Schema({
  endpoint: { type: String, required: true, unique: true },
  keys: {
    p256dh: { type: String, required: true },
    auth: { type: String, required: true }
  }
}, { timestamps: true });

const Subscription = mongoose.model('Subscription', subscriptionSchema);

// Configuración de la app
const app = express();
const port = process.env.PORT || 4000;

// Middleware
app.use(express.json());
app.use(cors());

// Conexión a DB
connectDB();

// API endpoints
app.use('/api/food', foodRouter);
app.use('/images', express.static('uploads'));
app.use('/api/user', userRouter);
app.use('/api/cafetin', cafetinRouter);
app.use('/api/order', orderRouter);
app.use('/api/collaborators', collaboratorRouter);
app.get('/', (req, res) => {
  res.send('API Working');
});

// Ruta para suscribirse (guarda en MongoDB, evita duplicados por endpoint)
app.post('/api/subscribe', async (req, res) => {
  const subscription = req.body;
  try {
    const existing = await Subscription.findOne({ endpoint: subscription.endpoint });
    if (!existing) {
      const newSub = new Subscription(subscription);
      await newSub.save();
      console.log('Nueva suscripción guardada en DB:', subscription.endpoint);
    } else {
      console.log('Suscripción ya existe:', subscription.endpoint);
    }
    res.status(201).json({ message: 'Suscripción guardada' });
  } catch (error) {
    console.error('Error guardando suscripción:', error);
    res.status(500).json({ error: 'Error interno al guardar suscripción' });
  }
});

// Ruta para enviar notificaciones (lee de MongoDB, envía a todas, maneja expiradas)
app.post('/api/notify', async (req, res) => {
  const { title, message } = req.body; // Ajusta a 'body' si prefieres consistencia con SW
  const payload = JSON.stringify({
    title,
    body: message // Usa 'body' para matching con SW
  });

  try {
    const subs = await Subscription.find();
    const promises = subs.map(async (sub) => {
      try {
        await webpush.sendNotification(sub.toObject(), payload);
      } catch (err) {
        console.error('Error enviando a suscripción:', sub.endpoint, err);
        if (err.statusCode === 410 || err.statusCode === 404) { // Expirada o no encontrada
          await Subscription.deleteOne({ _id: sub._id });
          console.log('Suscripción eliminada (expirada):', sub.endpoint);
        }
      }
    });
    await Promise.all(promises);
    res.json({ success: true, message: 'Notificaciones enviadas' });
  } catch (error) {
    console.error('Error general enviando notificaciones:', error);
    res.status(500).json({ error: 'Error interno al enviar notificaciones' });
  }
});

// Inicia el servidor
app.listen(port, () => {
  console.log(`Server started on http://localhost:${port}`);
});