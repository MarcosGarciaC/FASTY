import collaboratorModel from "../models/collaboratorModel.js";
import cafetinModel from "../models/cafetinModel.js";
import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import validator from 'validator';

// Login collaborator
const loginCollaborator = async (req, res) => {
  const { email, password } = req.body;
  try {
    const collaborator = await collaboratorModel.findOne({ email });
    if (!collaborator) {
      return res.json({ success: false, message: "El colaborador no existe" });
    }

    if (collaborator.role !== 'cafeteria_employee') {
      return res.json({ success: false, message: "Rol de colaborador no permitido" });
    }

    const isMatch = await bcrypt.compare(password, collaborator.password);
    if (!isMatch) {
      return res.json({ success: false, message: "Credenciales inválidas" });
    }

    const token = createToken(collaborator._id);
    res.json({
      success: true,
      token,
      collaborator: {
        _id: collaborator._id,
        full_name: collaborator.full_name,
        email: collaborator.email,
        role: collaborator.role,
      }
    });
  } catch (error) {
    console.error('Error in loginCollaborator:', error);
    res.json({ success: false, message: "Error al iniciar sesión" });
  }
};

const createToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET);
};

// Register collaborator
const registerCafeteriaEmployee = async (req, res) => {
  const { full_name, email, password, phone, cafetin_id } = req.body;
  try {
    // Verificar si el colaborador ya existe
    const exists = await collaboratorModel.findOne({ email });
    if (exists) {
      return res.json({ success: false, message: "El colaborador ya existe" });
    }

    // Validar cafetin_id
    if (!cafetin_id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: "ID de cafetería inválido" });
    }

    // Verificar si la cafetería existe
    const cafetin = await cafetinModel.findById(cafetin_id);
    if (!cafetin) {
      return res.status(404).json({ success: false, message: "Cafetería no encontrada" });
    }

    // Validaciones básicas
    if (!validator.isEmail(email)) {
      return res.json({ success: false, message: "Correo inválido" });
    }

    if (password.length < 8) {
      return res.json({ success: false, message: "La contraseña debe tener al menos 8 caracteres" });
    }

    // Encriptar la contraseña
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Crear nuevo colaborador
    const newCollaborator = new collaboratorModel({
      full_name,
      email,
      password: hashedPassword,
      phone,
      role: 'cafeteria_employee',
      cafetin_id,
      status: 'active'
    });

    await newCollaborator.save();

    res.json({ success: true, message: "Colaborador registrado exitosamente. Ya puedes iniciar sesión." });
  } catch (error) {
    console.error('Error in registerCafeteriaEmployee:', error);
    res.status(500).json({ success: false, message: "Error al registrar el colaborador", error: error.message });
  }
};

// Update password
const updatePassword = async (req, res) => {
  const { email, currentPassword, newPassword } = req.body;

  try {
    const collaborator = await collaboratorModel.findOne({ email });

    if (!collaborator) {
      return res.json({ success: false, message: "Colaborador no encontrado" });
    }

    const isMatch = await bcrypt.compare(currentPassword, collaborator.password);

    if (!isMatch) {
      return res.json({ success: false, message: "La contraseña actual es incorrecta" });
    }

    if (newPassword.length < 8) {
      return res.json({ success: false, message: "La nueva contraseña debe tener al menos 8 caracteres" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    collaborator.password = hashedPassword;
    await collaborator.save();

    res.json({ success: true, message: "Contraseña actualizada exitosamente" });
  } catch (error) {
    console.error('Error in updatePassword:', error);
    res.json({ success: false, message: "Error al actualizar la contraseña" });
  }
};

// Fetch cafeteria workers
const getCafeteriaWorkers = async (req, res) => {
  const { cafetin_id } = req.params;

  try {
    // Validate cafetin_id
    if (!cafetin_id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: "ID de cafetería inválido" });
    }

    // Fetch the cafeteria
    const cafetin = await cafetinModel.findById(cafetin_id);
    if (!cafetin) {
      return res.status(404).json({ success: false, message: "Cafetería no encontrada" });
    }

    // Fetch employees (cafeteria_employee) associated with the cafeteria, only active ones
    const employees = await collaboratorModel.find({ 
      role: 'cafeteria_employee', 
      cafetin_id,
      status: 'active'
    }).select('full_name email phone role status');

    // Return employees
    const workers = employees.map(emp => ({ ...emp.toObject(), isOwner: false }));

    res.json({ success: true, workers });
  } catch (error) {
    console.error('Error in getCafeteriaWorkers:', error);
    res.status(500).json({ success: false, message: "Error al obtener los trabajadores", error: error.message });
  }
};

// Deactivate collaborator
const deactivateCollaborator = async (req, res) => {
  const { collaborator_id } = req.params;

  try {
    // Validate collaborator_id
    if (!collaborator_id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: "ID de colaborador inválido" });
    }

    // Find the collaborator
    const collaborator = await collaboratorModel.findById(collaborator_id);
    if (!collaborator) {
      return res.status(404).json({ success: false, message: "Colaborador no encontrado" });
    }

    // Update status to inactive
    collaborator.status = 'inactive';
    await collaborator.save();

    res.json({ success: true, message: "Colaborador desactivado exitosamente" });
  } catch (error) {
    console.error('Error in deactivateCollaborator:', error);
    res.status(500).json({ success: false, message: "Error al desactivar el colaborador", error: error.message });
  }
};

export { loginCollaborator, registerCafeteriaEmployee, updatePassword, getCafeteriaWorkers, deactivateCollaborator };