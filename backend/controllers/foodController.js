import { log } from "console";
import foodModel from "../models/foodModel.js";
import { v4 as uuidv4 } from 'uuid';
import supabase from "../config/supabaseClient.js";

const addFood = async (req, res) => {
  try {
    let imageUrl = '';

    // Manejo de la imagen
    if (req.file) {
      if (!req.file.buffer || req.file.buffer.length === 0) {
        return res.status(400).json({ success: false, message: "Uploaded file is empty" });
      }

      const ext = req.file.originalname.split('.').pop();
      const filePath = `foods/${uuidv4()}.${ext}`;

      const { data, error } = await supabase.storage
        .from('foods')
        .upload(filePath, req.file.buffer, {
          contentType: req.file.mimetype,
        });

      if (error) {
        console.error("Supabase Upload Error:", error.message, error);
        return res.status(500).json({ success: false, message: "Error uploading image", error: error.message });
      }

      const { data: publicUrlData } = supabase.storage
        .from('foods')
        .getPublicUrl(filePath);

      if (!publicUrlData?.publicUrl) {
        return res.status(500).json({ success: false, message: "Failed to retrieve image URL" });
      }

      imageUrl = publicUrlData.publicUrl;
    } else {
      return res.status(400).json({ success: false, message: "No image file provided" });
    }

    // Procesar available_days
    let availableDays = [];
    if (req.body.is_menu_of_the_day === 'true' || req.body.is_menu_of_the_day === true) {
      availableDays = Array.isArray(req.body.available_days)
        ? req.body.available_days
        : typeof req.body.available_days === 'string'
          ? req.body.available_days.split(',').map(day => day.trim())
          : [];
    }

    // Procesar bastimentos
    let bastimentos = [];
    try {
      if (req.body.bastimentos) {
        bastimentos = JSON.parse(req.body.bastimentos);
        bastimentos = bastimentos
          .filter(b => b.name && b.name.trim() !== "")
          .map(b => ({
            name: b.name,
            is_available: b.is_available !== undefined ? Boolean(b.is_available) : true,
            additional_price: Number(b.additional_price) || 0,
          }));
      }
    } catch (err) {
      console.error("Error parsing bastimentos:", err.message);
      return res.status(400).json({ success: false, message: "Invalid bastimentos format", error: err.message });
    }

    // Procesar extras
    let extras = [];
    try {
      if (req.body.extras) {
        extras = JSON.parse(req.body.extras);
        extras = extras
          .filter(e => e.name && e.name.trim() !== "")
          .map(e => {
            const additionalPrice = Number(e.additional_price);
            if (isNaN(additionalPrice) || additionalPrice < 0) {
              throw new Error(`Invalid additional_price for extra: ${e.name}`);
            }
            return {
              name: e.name,
              is_available: e.is_available !== undefined ? Boolean(e.is_available) : true,
              additional_price: additionalPrice,
            };
          });
      }
    } catch (err) {
      console.error("Error parsing extras:", err.message);
      return res.status(400).json({ success: false, message: "Invalid extras format", error: err.message });
    }

    // Procesar public_discount_goal con validación estricta
    let publicDiscountGoal = [];
    try {
      if (req.body.public_discount_goal) {
        publicDiscountGoal = JSON.parse(req.body.public_discount_goal);
        if (!Array.isArray(publicDiscountGoal)) {
          publicDiscountGoal = [publicDiscountGoal];
        }
        // Filtrar solo valores válidos y normalizar
        publicDiscountGoal = publicDiscountGoal
          .filter(role => role && typeof role === 'string' && ['student', 'professor', 'admin_worker'].includes(role.toLowerCase()))
          .map(role => role.toLowerCase());
      }
    } catch (err) {
      console.error("Error parsing public_discount_goal:", err.message);
      return res.status(400).json({ success: false, message: "Invalid public_discount_goal format", error: err.message });
    }

    // Crear el documento
    const food = new foodModel({
      name: req.body.name,
      description: req.body.description,
      price: Number(req.body.price),
      category: req.body.category,
      ingredients: req.body.ingredients ? JSON.parse(req.body.ingredients) : [],
      is_available: req.body.is_available === 'true' || req.body.is_available === true,
      preparation_time: Number(req.body.preparation_time),
      daily_quantity: Number(req.body.daily_quantity),
      cafeteria_id: req.body.cafeteria_id,
      discount_percentage: Number(req.body.discount_percentage) || 0,
      is_discount_available: req.body.is_discount_available === 'true' || req.body.is_discount_available === true,
      public_discount_goal: publicDiscountGoal,
      image: imageUrl,
      is_menu_of_the_day: req.body.is_menu_of_the_day === 'true' || req.body.is_menu_of_the_day === true,
      available_days: availableDays,
      bastimentos,
      extras,
    });

    await food.save();
    res.json({ success: true, message: "Food Added" });
  } catch (error) {
    console.error("Add Food Error:", {
      message: error.message,
      stack: error.stack,
      code: error.code,
      name: error.name,
      details: error.errors, // Incluir detalles de validación
    });
    res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
  }
};

const listFood = async (req, res) => {
  try {
    const foods = await foodModel.find({});
    res.json({ success: true, data: foods });
  } catch (error) {
    console.error("List Food Error:", error);
    res.json({ success: false, message: "Error fetching food list" });
  }
};

const removeFood = async (req, res) => {
  try {
    const food = await foodModel.findById(req.body.id);
    if (!food) {
      return res.status(404).json({ success: false, message: "Food not found" });
    }

    if (food.image) {
      // Extract file path from Supabase URL
      const filePath = food.image.split('/').slice(-2).join('/');
      const { error } = await supabase.storage
        .from('foods')
        .remove([filePath]);
      if (error) {
        console.error("Supabase Delete Error:", error.message, error);
      }
    }

    await foodModel.findByIdAndDelete(req.body.id);
    res.json({ success: true, message: "Food Removed" });
  } catch (error) {
    console.error("Remove Food Error:", error);
    res.json({ success: false, message: "Error removing food" });
  }
};

const listFoodByCafeteriaId = async (req, res) => {
  const cafeteriaId = req.params.cafeteria_id;
  try {
    const foods = await foodModel.find({ cafeteria_id: cafeteriaId });
    res.json({ success: true, data: foods });
  } catch (error) {
    console.error("List Food by Cafeteria Error:", error);
    res.json({ success: false, message: "Error fetching food by cafeteria ID" });
  }
};

const updateFood = async (req, res) => {
  try {
    console.log("Datos recibidos en updateFood:", req.body, req.file);
    const { id } = req.body;
    let updateData = {
      name: req.body.name,
      description: req.body.description,
      price: Number(req.body.price),
      category: req.body.category,
      ingredients: req.body.ingredients ? JSON.parse(req.body.ingredients) : [],
      is_available: req.body.is_available === 'true' || req.body.is_available === true,
      preparation_time: Number(req.body.preparation_time),
      daily_quantity: Number(req.body.daily_quantity),
      discount_percentage: Number(req.body.discount_percentage) || 0,
      is_discount_available: req.body.is_discount_available === 'true' || req.body.is_discount_available === true,
      public_discount_goal: req.body.public_discount_goal ? JSON.parse(req.body.public_discount_goal) : [],
      is_menu_of_the_day: req.body.is_menu_of_the_day === 'true' || req.body.is_menu_of_the_day === true,
      available_days: Array.isArray(req.body.available_days)
        ? req.body.available_days
        : typeof req.body.available_days === 'string'
          ? req.body.available_days.split(',').map(day => day.trim())
          : [],
      bastimentos: req.body.bastimentos
        ? JSON.parse(req.body.bastimentos)
            .filter(b => b.name && b.name.trim() !== "")
            .map(b => ({
              name: b.name,
              additional_price: Number(b.additional_price) || 0,
            }))
        : [],
      extras: req.body.extras
        ? JSON.parse(req.body.extras)
            .filter(e => e.name && e.name.trim() !== "")
            .map(e => {
              const additionalPrice = Number(e.additional_price);
              if (isNaN(additionalPrice) || additionalPrice < 0) {
                throw new Error(`Invalid additional_price for extra: ${e.name}`);
              }
              return {
                name: e.name,
                additional_price: additionalPrice,
                is_available: e.is_available !== undefined ? Boolean(e.is_available) : true,
              };
            })
        : [],
    };

    if (req.file) {
      if (!req.file.buffer || req.file.buffer.length === 0) {
        return res.status(400).json({ success: false, message: "Uploaded file is empty" });
      }

      const food = await foodModel.findById(id);
      if (food?.image) {
        const oldFilePath = food.image.split('/').slice(-2).join('/');
        const { error } = await supabase.storage
          .from('foods')
          .remove([oldFilePath]);
        if (error) {
          console.error("Supabase Delete Error:", error.message, error);
        }
      }

      const ext = req.file.originalname.split('.').pop();
      const filePath = `foods/${uuidv4()}.${ext}`;
      const { data, error } = await supabase.storage
        .from('foods')
        .upload(filePath, req.file.buffer, {
          contentType: req.file.mimetype,
        });

      if (error) {
        console.error("Supabase Upload Error:", error.message, error);
        return res.status(500).json({ success: false, message: "Error uploading new image" });
      }

      const { data: publicUrlData } = supabase.storage
        .from('foods')
        .getPublicUrl(filePath);
      if (!publicUrlData?.publicUrl) {
        return res.status(500).json({ success: false, message: "Failed to retrieve image URL" });
      }

      updateData.image = publicUrlData.publicUrl;
    }

    Object.keys(updateData).forEach(key => updateData[key] === undefined && delete updateData[key]);

    const updatedFood = await foodModel.findByIdAndUpdate(id, updateData, { new: true });

    if (!updatedFood) {
      return res.json({ success: false, message: "Comida no encontrada" });
    }

    res.json({ success: true, message: "Comida actualizada", data: updatedFood });
  } catch (error) {
    console.error("Update Food Error:", error);
    res.status(500).json({ success: false, message: "Error al actualizar la comida", error: error.message });
  }
};

// ... otros controladores

const listDiscountedFood = async (req, res) => {
  const cafeteriaId = req.params.cafeteria_id;
  try {
    const discountedFoods = await foodModel.find({
      cafeteria_id: cafeteriaId,
      is_discount_available: true,
      discount_percentage: { $gt: 0 }
    });
    res.json({ success: true, data: discountedFoods });
  } catch (error) {
    console.error("List Discounted Food Error:", error);
    res.status(500).json({ success: false, message: "Error fetching discounted food list for cafeteria" });
  }
};

const listAllDiscounts = async (req, res) => {
  const cafeteriaId = req.params.cafeteria_id;
  try {
    const discountedFoods = await foodModel.find({
      cafeteria_id: cafeteriaId,
    });
    res.json({ success: true, data: discountedFoods });
  } catch (error) {
    console.error("List All Discounts Error:", error);
    res.status(500).json({ success: false, message: "Error fetching all discounts for cafeteria" });
  }
};

const updateFoodDiscount = async (req, res) => {
  try {
    const { id, discount_percentage, is_discount_available, public_discount_goal } = req.body;

    // Validate required fields
    if (!id) {
      return res.status(400).json({ success: false, message: "Food ID is required" });
    }

    // Prepare update data
    let updateData = {};
    if (discount_percentage !== undefined) {
      // Validate discount_percentage
      const discount = parseFloat(discount_percentage);
      if (isNaN(discount) || discount < 0 || discount > 100) {
        return res.status(400).json({ success: false, message: "Discount percentage must be a number between 0 and 100" });
      }
      updateData.discount_percentage = discount;
    }
    if (is_discount_available !== undefined) {
      updateData.is_discount_available = Boolean(is_discount_available);
    }
    if (public_discount_goal !== undefined) {
      if (!Array.isArray(public_discount_goal)) {
        return res.status(400).json({ success: false, message: "public_discount_goal debe ser un arreglo" });
      }

      updateData.public_discount_goal = public_discount_goal;
    }

    // Check if there's anything to update
    if (Object.keys(updateData).length === 0) {
      return res.status(400).json({ success: false, message: "No valid discount fields provided to update" });
    }

    // Update the food item
    const updatedFood = await foodModel.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true }
    );

    if (!updatedFood) {
      return res.status(404).json({ success: false, message: "Comida no encontrada" });
    }

    res.json({ success: true, message: "Descuento actualizado", data: updatedFood });
  } catch (error) {
    console.error("Update Food Discount Error:", error);
    res.status(500).json({ success: false, message: "Error al actualizar el descuento", error: error.message });
  }
};

export { addFood, listFood, removeFood, listFoodByCafeteriaId, updateFood, listDiscountedFood, updateFoodDiscount, listAllDiscounts };
