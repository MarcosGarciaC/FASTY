import mongoose from 'mongoose';
const { Schema, Types } = mongoose;

const collaboratorSchema = new Schema({
  _id: { type: Types.ObjectId, required: true, auto: true },
    
  cafetin_id: {
    type: Types.ObjectId,
    ref: 'cafetins',
    required: true,
    index: true
  },
  
  full_name: { type: String, required: true },
  email: { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true }, // Se recomienda almacenar hash

  phone: { type: String, default: '', required: true },
  profile_image: { type: String, default: '' }, // URL de imagen
  status: {
    type: String,
    enum: ['pending', 'active', 'inactive'],
    default: 'pending'
  },
  verificationToken: { type: String },
  role: {
    type: String,
    enum: ['cafeteria_employee'],
    default: 'cafeteria_employee'
  },
  
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now }

  
}, {minimize:false});

collaboratorSchema.pre('save', function (next) {
  this.updated_at = Date.now();
  next();
});

const userModel = mongoose.models.collaborator || mongoose.model('collaborator', collaboratorSchema);

export default userModel;