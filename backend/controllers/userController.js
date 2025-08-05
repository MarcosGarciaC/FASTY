// En userController.js
import userModel from "../models/userModel.js";
import cafetinModel from "../models/cafetinModel.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import validator from "validator";
import crypto from "crypto";
import nodemailer from "nodemailer";

const forgotPassword = async (req, res) => {
  const { email } = req.body;

  try {
    if (!email) {
      return res.status(400).json({ success: false, message: "Email requerido" });
    }

    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: "Usuario no encontrado" });
    }

    // Generar token de recuperación
    const token = crypto.randomBytes(32).toString("hex");
    user.resetToken = token;
    user.resetTokenExpire = Date.now() + 3600000; // 1 hora
    await user.save();

    const resetLink = `${process.env.FRONTEND_URL}/reset-password?token=${token}&email=${user.email}`;

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });

    const mailOptions = {
      from: '"FASTY" <no-reply@fasty.com>',
      to: user.email,
      subject: "Recuperación de contraseña - FASTY",
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; background-color: #000; color: #fff; padding: 20px; border-radius: 8px;">
          <h2>Recupera tu contraseña</h2>
          <p>Haz clic en el siguiente enlace para restablecer tu contraseña:</p>
          <a href="${resetLink}" style="color: #00bfff;">${resetLink}</a>
          <p>Este enlace expirará en 1 hora.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);
    res.json({ success: true, message: "Correo de recuperación enviado con éxito" });
  } catch (error) {
    console.error("Error en forgotPassword:", error);
    res.status(500).json({ success: false, message: "Error al enviar el correo. Intenta nuevamente." });
  }
};

const resetPassword = async (req, res) => {
  const { token, email, password } = req.body;

  try {
    if (!token || !email || !password) {
      return res.status(400).json({ success: false, message: "Datos incompletos" });
    }

    const user = await userModel.findOne({ email, resetToken: token });

    if (!user) {
      return res.status(400).json({ success: false, message: "Token inválido o usuario no encontrado" });
    }

    if (user.resetTokenExpire < Date.now()) {
      return res.status(400).json({ success: false, message: "El enlace ha expirado" });
    }

    if (password.length < 8) {
      return res.status(400).json({ success: false, message: "La contraseña debe tener al menos 8 caracteres" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    user.password = hashedPassword;
    user.resetToken = undefined;
    user.resetTokenExpire = undefined;
    await user.save();

    res.json({ success: true, message: "Contraseña restablecida exitosamente" });
  } catch (error) {
    console.error("Error en resetPassword:", error);
    res.status(500).json({ success: false, message: "Error al restablecer la contraseña" });
  }
};


const sendVerificationEmail = async (user) => {
  const token = crypto.randomBytes(32).toString("hex");
  user.verificationToken = token;
  await user.save();

  const link = `${process.env.FRONTEND_URL}/verify-email?token=${token}&email=${user.email}`;

  const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  const mailOptions = {
    from: '"FASTY" <no-reply@fasty.com>',
    to: user.email,
    subject: "Confirma tu cuenta",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #000; color: #ffffff; padding: 20px; border-radius: 8px; text-align: center;">
        <img src="https://fastynn.netlify.app/assets/fasty_logo-BL5_-Dqk.png" alt="Fasty Logo" style="width: 90px; height: 90px; margin: 10px auto; display: block;">
        <h2 style="color: #ffffff; font-size: 20px; margin-bottom: 20px;">¡Bienvenido a FASTY!</h2>
        <p style="color: #808080; font-size: 14px; margin-bottom: 20px;">
          Gracias por registrarte. Por favor, haz clic en el botón de abajo para verificar tu cuenta y comenzar a usar FASTY.
        </p>
        <a href="${link}" style="background-color: #0095f6; color: #ffffff; padding: 10px 20px; border-radius: 10px; text-decoration: none; font-size: 14px; font-weight: 400; display: inline-block; transition: background-color 0.3s ease;">
          Verificar Cuenta
        </a>
        <p style="color: #808080; font-size: 12px; margin-top: 20px;">
          Si el botón no funciona, copia y pega este enlace en tu navegador:<br>
          <a href="${link}" style="color: #0095f6; text-decoration: none;">${link}</a>
        </p>
        <p style="color: #808080; font-size: 12px; margin-top: 20px;">
          Si no te registraste en FASTY, ignora este correo.
        </p>
        <hr style="border: 1px solid #333; margin: 20px 0;">
        <p style="color: #808080; font-size: 12px;">
          © 2025 FASTY. Todos los derechos reservados.
        </p>
      </div>
    `,
  };

  await transporter.sendMail(mailOptions);
};

// login user, register user, registerCafeteriaEmployee, verifyEmail, getCafeteriaWorkers, createToken (sin cambios)
const loginUser = async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.json({ success: false, message: "El usuario no existe" });
    }

    if (!["student", "professor", "admin_worker", "cafeteria_owner", "cafeteria_employee"].includes(user.role)) {
      return res.json({ success: false, message: "Rol de usuario no permitido" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.json({ success: false, message: "Credenciales inválidas" });
    }

    if (user.status !== "active") {
      return res.json({ success: false, message: "Debes confirmar tu correo para iniciar sesión" });
    }

    const token = createToken(user._id);
    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        full_name: user.full_name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "Error al iniciar sesión" });
  }
};

const createToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET);
};

const registerUser = async (req, res) => {
  const { full_name, email, password, phone, role } = req.body;
  try {
    const exists = await userModel.findOne({ email });
    if (exists) {
      return res.json({ success: false, message: "El usuario ya existe" });
    }

    if (!["student", "professor", "admin_worker", 'cafeteria_owner'].includes(role)) {
      return res.json({ success: false, message: "Rol no válido. Debe ser estudiante, profesor o personal administrativo" });
    }

    if (!validator.isEmail(email)) {
      return res.json({ success: false, message: "Correo inválido" });
    }

    if (password.length < 8) {
      return res.json({ success: false, message: "La contraseña debe tener al menos 8 caracteres" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new userModel({
      full_name,
      email,
      password: hashedPassword,
      phone,
      role,
      status: "pending",
    });

    await newUser.save();
    await sendVerificationEmail(newUser);

    res.json({ success: true, message: "Te hemos enviado un correo para verificar tu cuenta" });
  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "Error durante el registro" });
  }
};

const registerCafeteriaEmployee = async (req, res) => {
  const { full_name, email, password, phone, cafeteria_id } = req.body;
  try {
    const exists = await userModel.findOne({ email });
    if (exists) {
      return res.json({ success: false, message: "El usuario ya existe" });
    }

    if (!cafeteria_id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: "ID de cafetería inválido" });
    }

    const cafeteria = await cafetinModel.findById(cafeteria_id);
    if (!cafeteria) {
      return res.status(404).json({ success: false, message: "Cafetería no encontrada" });
    }

    if (!validator.isEmail(email)) {
      return res.json({ success: false, message: "Correo inválido" });
    }

    if (password.length < 8) {
      return res.json({ success: false, message: "La contraseña debe tener al menos 8 caracteres" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const newUser = new userModel({
      full_name,
      email,
      password: hashedPassword,
      phone,
      role: "cafeteria_employee",
      cafeteria_id,
      status: "pending",
    });

    await newUser.save();
    await sendVerificationEmail(newUser);

    res.json({ success: true, message: "Colaborador registrado. Se ha enviado un correo para verificar la cuenta." });
  } catch (error) {
    console.error("Error in registerCafeteriaEmployee:", error);
    res.status(500).json({ success: false, message: "Error al registrar el colaborador", error: error.message });
  }
};

const verifyEmail = async (req, res) => {
  const { token, email } = req.query;

  try {
    const user = await userModel.findOne({ email, verificationToken: token });
    if (!user) {
      return res.status(400).json({ success: false, message: "Token inválido o expirado" });
    }

    user.status = "active";
    user.verificationToken = undefined;
    await user.save();

    res.json({ success: true, message: "Cuenta verificada exitosamente. Ya puedes iniciar sesión." });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: "Error al verificar la cuenta" });
  }
};

const getCafeteriaWorkers = async (req, res) => {
  const { cafeteria_id } = req.params;

  try {
    if (!cafeteria_id.match(/^[0-9a-fA-F]{24}$/)) {
      return res.status(400).json({ success: false, message: "ID de cafetería inválido" });
    }

    const cafeteria = await cafetinModel.findById(cafeteria_id);
    if (!cafeteria) {
      return res.status(404).json({ success: false, message: "Cafetería no encontrada" });
    }

    const owner = await userModel.findOne({
      role: "cafeteria_owner",
      _id: cafeteria.owner_id,
    }).select("full_name email role");

    if (!owner) {
      return res.status(404).json({ success: false, message: "Propietario no encontrado" });
    }

    const employees = await userModel.find({
      role: "cafeteria_employee",
      cafeteria_id,
    }).select("full_name email role");

    const workers = [
      { ...owner.toObject(), isOwner: true },
      ...employees.map((emp) => ({ ...emp.toObject(), isOwner: false })),
    ];

    res.json({ success: true, workers });
  } catch (error) {
    console.error("Error in getCafeteriaWorkers:", error);
    res.status(500).json({ success: false, message: "Error al obtener los trabajadores", error: error.message });
  }
};

// update password
const updatePassword = async (req, res) => {
  const { email, currentPassword, newPassword } = req.body;

  try {
    const user = await userModel.findOne({ email });

    if (!user) {
      return res.json({ success: false, message: "User not found" });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);

    if (!isMatch) {
      return res.json({ success: false, message: "Current password is incorrect" });
    }

    if (newPassword.length < 8) {
      return res.json({ success: false, message: "New password must be at least 8 characters" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    user.password = hashedPassword;
    await user.save();

    res.json({ success: true, message: "Password updated successfully" });

  } catch (error) {
    console.log(error);
    res.json({ success: false, message: "Error updating password" });
  }
};


const updateUserProfile = async (req, res) => {
  const { email, password, full_name, phone } = req.body;

  try {
    // Validar campos requeridos
    if (!email || !password) {
      return res.status(400).json({ 
        success: false, 
        message: "Se requiere email y contraseña para actualizar el perfil" 
      });
    }

    // Buscar usuario por email
    const user = await userModel.findOne({ email });
    if (!user) {
      return res.status(404).json({ 
        success: false, 
        message: "Usuario no encontrado" 
      });
    }

    // Verificar contraseña
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ 
        success: false, 
        message: "Contraseña incorrecta" 
      });
    }

    // Validar y actualizar campos
    if (full_name && full_name.trim() !== "") {
      user.full_name = full_name.trim();
    }

    if (phone && phone.trim() !== "") {
      user.phone = phone.trim();
    }

    // Guardar cambios
    await user.save();

    res.json({ 
      success: true, 
      message: "Perfil actualizado exitosamente",
      user: {
        full_name: user.full_name,
        email: user.email,
        phone: user.phone,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Error al actualizar perfil:", error);
    res.status(500).json({ 
      success: false, 
      message: "Error al actualizar el perfil",
      error: error.message 
    });
  }
};

export { loginUser, registerUser, registerCafeteriaEmployee, verifyEmail, getCafeteriaWorkers, updatePassword, updateUserProfile, forgotPassword, resetPassword };
