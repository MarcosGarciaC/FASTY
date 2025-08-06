import mongoose from 'mongoose';
const { Schema, Types } = mongoose;

const orderSchema = new Schema({
  _id: { type: Types.ObjectId, required: true, auto: true },

  user_id: {
    type: Types.ObjectId,
    ref: 'user',
    required: true
  },

  cafeteria_id: {
    type: Types.ObjectId,
    ref: 'cafetin',
    required: true
  },

  items: [{
    food_id: {
      type: Types.ObjectId,
      ref: 'food',
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    price: {
      type: Number,
      required: true,
      min: 0
    },
    special_instructions: {
      type: String,
      default: ''
    }
  }],

  total_amount: {
    type: Number,
    required: true,
    min: 0
  },

  pickup_time: {
    type: Date,
    required: true,
    validate: {
      validator: function(value) {
        return value > new Date();
      },
      message: 'La hora de recogida debe ser en el futuro'
    }
  },

  status: {
    type: String,
    enum: ['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'completed', 'cancelled'],
    default: 'pending'
  },

  payment_method: {
    type: String,
    enum: ['cash', 'card', 'university_card'],
    required: true
  },

  order_type: {
    type: String,
    enum: ['local', 'out'],
    required: true,
    default: 'out'
  },

  payment_status: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending'
  },

  confirmation_code: {
    type: String,
    required: true,
    unique: true,
    index: true
  },

  rating: {
    type: Number,
    min: 0,
    max: 5,
    default: 0
  },

  feedback: {
    type: String,
    default: ''
  },

  cancel_reason: {
    type: String,
    default: ''
  },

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
  toJSON: { 
    virtuals: true,
    transform: (doc, ret) => {
      ret.created_at = ret.created_at ? ret.created_at.toISOString() : null;
      ret.pickup_time = ret.pickup_time ? ret.pickup_time.toISOString() : null;
      ret.updated_at = ret.updated_at ? ret.updated_at.toISOString() : null;
      return ret;
    }
  },
  toObject: { virtuals: true }
});

// Índices para mejorar el rendimiento
orderSchema.index({ user_id: 1 });
orderSchema.index({ cafeteria_id: 1 });
orderSchema.index({ status: 1 });
orderSchema.index({ pickup_time: 1 });
orderSchema.index({ created_at: -1 });

// Middleware para actualizar automáticamente updated_at
orderSchema.pre('save', function(next) {
  if (this.isModified() && this.status === 'delivered') {
    return next(new Error('No se pueden modificar órdenes con estado "delivered"'));
  }
  this.updated_at = new Date();
  next();
});

// Middleware para validar transición de estado
orderSchema.pre('save', function(next) {
  if (this.isModified('status') && this.status === 'delivered') {
    const validTransitions = ['ready', 'preparing'];
    if (!validTransitions.includes(this.get('status', undefined, { getters: false }))) {
      return next(new Error('El estado solo puede cambiar a "delivered" desde "ready" o "preparing"'));
    }
  }
  next();
});

// Middleware para prevenir actualizaciones en órdenes entregadas
orderSchema.pre('findOneAndUpdate', async function(next) {
  const doc = await this.model.findOne(this.getQuery());
  if (doc && doc.status === 'delivered') {
    return next(new Error('No se pueden modificar órdenes con estado "delivered"'));
  }
  this.set({ updated_at: new Date() });
  next();
});

// Virtual para el tiempo restante
orderSchema.virtual('time_remaining').get(function() {
  const now = new Date();
  const diff = this.pickup_time - now;
  
  if (diff <= 0) return 'Expirado';
  
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  return `${hours}h ${minutes}m`;
});

// Método para depuración
orderSchema.methods.debugDates = function() {
  console.log('Debug Dates - created_at:', this.created_at, 'pickup_time:', this.pickup_time);
};

const Order = mongoose.models.order || mongoose.model('order', orderSchema);

export default Order;