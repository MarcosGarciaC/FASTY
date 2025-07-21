import mongoose from 'mongoose';
const { Schema, Types } = mongoose;

const userSchema = new Schema({
  _id: { type: Types.ObjectId, required: true, auto: true },

  full_name: { 
    type: String, 
    required: true,
    trim: true,
    maxlength: 100
  },

  email: { 
    type: String, 
    required: true, 
    unique: true,
    lowercase: true,
    trim: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Email no válido']
  },

  password: { 
    type: String, 
    required: true,
    select: false
  },

  phone: { 
    type: String,
    default: '',
    match: [/^[0-9]{10,15}$/, 'Número de teléfono no válido']
  },

  profile_image: { 
    type: String,
    default: ''
  },

  status: {
    type: String,
    enum: ['pending', 'active', 'suspended', 'deleted'],
    default: 'pending'
  },

  verificationToken: { 
    type: String,
    select: false
  },

  role: {
    type: String,
    enum: ['student', 'professor', 'admin_worker', 'cafeteria_employee', 'cafeteria_owner'],
    default: 'student',
    required: true
  },

  favorite_cafeterias: [{
    type: Types.ObjectId,
    ref: 'cafetin'
  }],

  dietary_restrictions: [{
    type: String,
    enum: ['vegetarian', 'vegan', 'gluten_free', 'lactose_free', 'halal', 'kosher']
  }],

  created_at: {
    type: Date,
    default: Date.now,
    immutable: true
  },

  updated_at: {
    type: Date,
    default: Date.now
  }

}, { 
  timestamps: false, // Usamos nuestros propios campos created_at/updated_at
  minimize: false 
});

// Índices
userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ role: 1 });
userSchema.index({ status: 1 });

// Middleware para actualizar automáticamente updated_at
userSchema.pre('save', function(next) {
  this.updated_at = new Date();
  
  if (this.isModified('password')) {
    // Aquí iría el hashing de la contraseña
  }
  
  next();
});

// Método para obtener nombre completo
userSchema.methods.getFullName = function() {
  return this.full_name;
};

// Virtual para el nombre del rol
userSchema.virtual('role_display').get(function() {
  const roleMap = {
    student: 'Estudiante',
    professor: 'Profesor',
    admin_worker: 'Personal Administrativo',
    cafeteria_employee: 'Empleado de Cafetería',
    cafeteria_owner: 'Dueño de Cafetería'
  };
  return roleMap[this.role] || this.role;
});

const User = mongoose.models.user || mongoose.model('user', userSchema);

export default User;