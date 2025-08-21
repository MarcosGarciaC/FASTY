// config/firebase.js
import admin from "firebase-admin";
import { readFileSync } from "fs";

// archivo descargado desde Firebase Console (Proyecto > Configuración > Cuentas de servicio)
const serviceAccount = JSON.parse(
  readFileSync(new URL("./firebase-service.json", import.meta.url))
);

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

export default admin;
