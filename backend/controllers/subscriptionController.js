import Subscription from "../models/subscriptionModel.js";

// Crear o actualizar suscripción
export const subscribe = async (req, res) => {
  try {
    const { subscription, user_id } = req.body;

    if (!subscription || !subscription.endpoint) {
      return res.status(400).json({ success: false, message: "Suscripción inválida" });
    }

    // Guardar o actualizar la suscripción
    const savedSub = await Subscription.findOneAndUpdate(
      { endpoint: subscription.endpoint }, // Buscar por endpoint único
      {
        user_id,
        endpoint: subscription.endpoint,
        keys: subscription.keys,
      },
      { upsert: true, new: true }
    );

    res.status(200).json({ success: true, data: savedSub });
  } catch (error) {
    console.error("Error al suscribir:", error);
    res.status(500).json({ success: false, message: "Error al registrar suscripción" });
  }
};

// Eliminar suscripción
export const unsubscribe = async (req, res) => {
  try {
    const { endpoint } = req.body;
    await Subscription.findOneAndDelete({ endpoint });
    res.status(200).json({ success: true, message: "Suscripción eliminada" });
  } catch (error) {
    console.error("Error al eliminar suscripción:", error);
    res.status(500).json({ success: false, message: "Error al eliminar suscripción" });
  }
};

// (Opcional) Notificar manualmente
import webpush from "web-push";
export const notify = async (req, res) => {
  try {
    const { user_id, title, message, url } = req.body;

    const subscriptions = await Subscription.find({ user_id });

    if (!subscriptions.length) {
      return res.status(404).json({ success: false, message: "No hay suscripciones para este usuario" });
    }

    const payload = JSON.stringify({ title, message, url });

    for (const sub of subscriptions) {
      await webpush.sendNotification(sub, payload).catch((err) => {
        console.error("Error enviando notificación:", err);
      });
    }

    res.status(200).json({ success: true, message: "Notificaciones enviadas" });
  } catch (error) {
    console.error("Error al notificar:", error);
    res.status(500).json({ success: false, message: "Error al enviar notificaciones" });
  }
};
