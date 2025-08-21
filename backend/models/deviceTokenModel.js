// models/deviceTokenModel.js
import mongoose from "mongoose";

const { Schema, Types } = mongoose;

const deviceTokenSchema = new Schema({
  user_id: { type: Types.ObjectId, ref: "user", required: true },
  cafeteria_id: { type: Types.ObjectId, ref: "cafetin" }, // opcional
  fcmToken: { type: String, required: true, unique: true },
  platform: { type: String, enum: ["android", "ios", "web"], default: "android" },
  created_at: { type: Date, default: Date.now },
});

deviceTokenSchema.index({ user_id: 1, fcmToken: 1 }, { unique: true });

const DeviceToken =
  mongoose.models.deviceToken ||
  mongoose.model("deviceToken", deviceTokenSchema);

export default DeviceToken;
