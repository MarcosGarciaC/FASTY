import mongoose from 'mongoose';
const { Schema, Types } = mongoose;

const foodSchema = new Schema({
  _id: { type: Types.ObjectId, required: true, auto: true },
  cafeteria_id: {
    type: Types.ObjectId,
    ref: 'cafetin',
    required: true
  },
  name: { type: String, required: true },
  description: { type: String, default: '' },
  price: { type: Number, required: true, min: 0 },
  category: {
    type: String,
    enum: ['Desayuno', 'Almuerzo', 'Bebida', 'Snack', 'Reposteria', 'Combo', 'Otros','Miscelania'],
    required: true
  },
  ingredients: { type: [String], default: [] },
  is_available: { type: Boolean, default: true },
  preparation_time: { type: Number, default: 0, min: 0 },
  daily_quantity: { type: Number, default: 0, min: 0 },
  image: { type: String, default: '' },
  discount_percentage: { type: Number, default: 0, min: 0, max: 100 },
  is_discount_available: { type: Boolean, default: false },
  public_discount_goal: {
    type: [String],
    enum: ['student', 'professor', 'admin_worker'],
    default: []
  },
  is_menu_of_the_day: { type: Boolean, default: false },
  available_days: {
    type: [String],
    enum: ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'],
    default: []
  },
  bastimentos: {
    type: [{
      name: { type: String, required: true },
      is_available: { type: Boolean, default: true },
      additional_price: { type: Number, default: 0, min: 0 }
    }],
    default: []
  },//Aquí añadí los extras, Mateo, vos podés ignorar el campo de precio la verdad
  extras: {
    type: [{
      name: { type: String, required: true },
      is_available: { type: Boolean, default: true },
      additional_price: { type: Number, default: 0, min: 0 }
    }],
    default: []
  },
  fresco_incluido: {
  type: [{
    name: { type: String, required: true }
  }],
  default:[]
  }
});

foodSchema.pre('save', function (next) {
  this.updated_at = Date.now();
  next();
});

const foodModel = mongoose.models.food || mongoose.model("food", foodSchema);

export default foodModel;