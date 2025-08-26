import DeviceToken from "../models/deviceTokenModel.js";
import admin from '../config/firebase.js'; // 👈 usamos el archivo centralizado

// Registrar o actualizar token FCM
export const registerToken = async (req, res) => {
  try {
    const { user_id, cafeteria_id, fcmToken, platform } = req.body;

    if (!user_id || !fcmToken) {
      return res.status(400).json({ success: false, message: "user_id y fcmToken son requeridos" });
    }

    const savedToken = await DeviceToken.findOneAndUpdate(
      { fcmToken },
      { user_id, cafeteria_id, fcmToken, platform },
      { upsert: true, new: true }
    );

    res.status(200).json({ success: true, data: savedToken });
  } catch (error) {
    console.error("❌ Error registrando token:", error);
    res.status(500).json({ success: false, message: "Error registrando token" });
  }
};

// Eliminar token (ej: logout)
export const unregisterToken = async (req, res) => {
  try {
    const { fcmToken } = req.body;

    if (!fcmToken) {
      return res.status(400).json({ success: false, message: "fcmToken requerido" });
    }

    await DeviceToken.findOneAndDelete({ fcmToken });

    res.status(200).json({ success: true, message: "Token eliminado" });
  } catch (error) {
    console.error("❌ Error eliminando token:", error);
    res.status(500).json({ success: false, message: "Error eliminando token" });
  }
};

// Enviar notificación
// sendNotification mejorado
export const sendNotification = async (req, res) => {
  try {
    const { user_id, title, body } = req.body;

    const tokens = await DeviceToken.find({ user_id }).select("fcmToken");
    if (!tokens.length) {
      return res.status(404).json({ success: false, message: "No hay tokens registrados" });
    }

    const message = {
      notification: { title, body },
      webpush: {
        notification: {
          icon: "https://fastynic.com/Fasty32px.png",
          click_action: "https://fastynic.com/dashboard",
        },
      },
      tokens: tokens.map((t) => t.fcmToken),
    };

    const response = await admin.messaging().sendEachForMulticast(message);

    // Limpieza de tokens inválidos
    const invalidTokens = [];
    response.responses.forEach((resp, idx) => {
      if (!resp.success) {
        console.error("❌ Token inválido:", tokens[idx].fcmToken, resp.error?.message);
        if (resp.error?.code === "messaging/registration-token-not-registered") {
          invalidTokens.push(tokens[idx].fcmToken);
        }
      }
    });

    if (invalidTokens.length > 0) {
      await DeviceToken.deleteMany({ fcmToken: { $in: invalidTokens } });
      console.log("🧹 Tokens inválidos eliminados:", invalidTokens.length);
    }

    res.json({ success: true, sent: response.successCount });
  } catch (err) {
    console.error("❌ Error enviando notificación:", err);
    res.status(500).json({ success: false, message: "Error enviando notificación" });
  }
};

