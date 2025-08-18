import mongoose from "mongoose";

const { Schema, Types } = mongoose;

const subscriptionSchema = new Schema({
  user_id: { type: Types.ObjectId, ref: "user", required: true }, // Relación con usuario
  endpoint: { type: String, required: true },
  keys: {
    p256dh: { type: String, required: true },
    auth: { type: String, required: true }
  },
  created_at: { type: Date, default: Date.now }
});

// Evitar duplicados por endpoint
subscriptionSchema.index({ endpoint: 1 }, { unique: true });

const SubscriptionModel =
  mongoose.models.subscription ||
  mongoose.model("subscription", subscriptionSchema);

export default SubscriptionModel;
