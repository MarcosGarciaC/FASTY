// controllers/subscriptionController.js
import DeviceToken from "../models/deviceTokenModel.js";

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
