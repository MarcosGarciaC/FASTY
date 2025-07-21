// En userController.js
import userModel from "../models/userModel.js";
import cafetinModel from "../models/cafetinModel.js";
import jwt from "jsonwebtoken";
import bcrypt from "bcrypt";
import validator from "validator";
import crypto from "crypto";
import nodemailer from "nodemailer";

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

    if (!["student", "professor", "admin_worker"].includes(role)) {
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

// Nueva función combinada para actualizar perfil y contraseña
const updateUser = async (req, res) => {
  const userId = req.user.id;
  const { full_name, email, phone } = req.body;

  try {
    console.log("Updating user:", { userId, body: req.body });

    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "Usuario no encontrado" });
    }

    if (!["student", "professor", "admin_worker"].includes(user.role)) {
      return res.status(403).json({ success: false, message: "No tienes permiso para actualizar estos datos" });
    }

    let updates = false;
    let message = [];

    if (full_name !== undefined || email !== undefined || phone !== undefined) {
      if (email !== undefined && !validator.isEmail(email)) {
        return res.json({ success: false, message: "Correo electrónico inválido" });
      }

      if (full_name !== undefined && !full_name.trim()) {
        return res.json({ success: false, message: "El nombre completo es requerido" });
      }

      if (email !== undefined && email !== user.email) {
        const emailExists = await userModel.findOne({ email });
        if (emailExists) {
          return res.json({ success: false, message: "Este correo ya está en uso por otro usuario" });
        }

        user.email = email;
        user.status = "pending";
        try {
          await sendVerificationEmail(user);
          message.push("Perfil actualizado. Se ha enviado un correo de verificación a tu nuevo email.");
        } catch (emailError) {
          console.error("Error sending verification email:", {
            message: emailError.message,
            stack: emailError.stack,
          });
          return res.status(500).json({ success: false, message: "Error al enviar el correo de verificación" });
        }
      }

      if (full_name !== undefined) user.full_name = full_name;
      if (phone !== undefined) user.phone = phone;

      if (full_name !== undefined || phone !== undefined) {
        message.push("Perfil actualizado exitosamente");
      }

      updates = true;
    }

    if (!updates) {
      return res.json({ success: false, message: "No se proporcionaron datos para actualizar" });
    }

    const savedUser = await user.save();
    res.json({
      success: true,
      message: message.join(" "),
      user: {
        _id: savedUser._id,
        full_name: savedUser.full_name,
        email: savedUser.email,
        phone: savedUser.phone,
        role: savedUser.role,
        status: savedUser.status,
      },
    });
  } catch (error) {
    console.error("Error in updateUser:", {
      message: error.message,
      code: error.code, // Capture MongoDB error code (e.g., E11000)
      stack: error.stack,
      userId,
      requestBody: req.body,
    });
    if (error.code === 11000) {
      return res.json({ success: false, message: "El correo electrónico ya está en uso por otro usuario" });
    }
    if (error.name === "ValidationError") {
      return res.json({ success: false, message: `Error de validación: ${error.message}` });
    }
    res.status(500).json({ success: false, message: `Error al actualizar el usuario: ${error.message}` });
  }
};

const updatePassword = async (req, res) => {
  const userId = req.user.id;
  const { currentPassword, newPassword } = req.body;

  try {
    const user = await userModel.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "Usuario no encontrado" });
    }

    if (!["student", "professor", "admin_worker"].includes(user.role)) {
      return res.status(403).json({ success: false, message: "No tienes permiso para actualizar la contraseña" });
    }

    if (
      currentPassword === undefined || currentPassword.trim() === "" ||
      newPassword === undefined || newPassword.trim() === ""
    ) {
      return res.json({ success: false, message: "Debes proporcionar tanto la contraseña actual como la nueva para actualizarla" });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.json({ success: false, message: "La contraseña actual es incorrecta" });
    }

    if (newPassword.length < 8) {
      return res.json({ success: false, message: "La nueva contraseña debe tener al menos 8 caracteres" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    user.password = hashedPassword;

    const savedUser = await user.save();
    res.json({ success: true, message: "Contraseña actualizada exitosamente" });
  } catch (error) {
    console.error("Error al actualizar contraseña:", error);
    res.status(500).json({ success: false, message: error.message || "Error al actualizar la contraseña" });
  }
};

export { loginUser, registerUser, registerCafeteriaEmployee, verifyEmail, getCafeteriaWorkers, updateUser, updatePassword };
