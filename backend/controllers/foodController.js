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
        console.error("Empty file buffer received");
        return res.status(400).json({ success: false, message: "Uploaded file is empty" });
      }

      const ext = req.file.originalname.split('.').pop();
      const filePath = `foods/${uuidv4()}.${ext}`;

      console.log("Uploading file to Supabase:", {
        filePath,
        mimeType: req.file.mimetype,
        bufferSize: req.file.buffer.length,
      });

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
        console.error("Failed to retrieve public URL");
        return res.status(500).json({ success: false, message: "Failed to retrieve image URL" });
      }

      imageUrl = publicUrlData.publicUrl;
    } else {
      console.error("No file provided in request");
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
    if (req.body.bastimentos) {
      bastimentos = Array.isArray(req.body.bastimentos)
        ? req.body.bastimentos
        : typeof req.body.bastimentos === 'string'
          ? JSON.parse(req.body.bastimentos)
          : [];
    }
     
    //procesar Frescos
      let fresco_incluido = [];
      if (req.body.fresco_incluido) {
      fresco_incluido = Array.isArray(req.body.fresco_incluido)
      ? req.body.fresco_incluido
      : typeof req.body.fresco_incluido === "string"
        ? JSON.parse(req.body.fresco_incluido)
        : [];

    // Validar fresco_incluido
    for (const fresco of fresco_incluido) {
      if (!fresco.name || typeof fresco.name !== 'string') {
        return res.status(400).json({ success: false, message: "Cada fresco incluido debe tener un nombre válido" });
      }
    }
  }
    // Procesar extras para añadirlos a la comida
    let extras = [];
    if (req.body.extras) {
      extras = Array.isArray(req.body.extras)
        ? req.body.extras
        : typeof req.body.extras === 'string'
          ? JSON.parse(req.body.extras)
          : [];
      
      // Validar extras
      for (const extra of extras) {
        if (!extra.name || typeof extra.name !== 'string') {
          return res.status(400).json({ success: false, message: "Each extra must have a valid name" });
        }
        if (extra.additional_price === undefined || isNaN(extra.additional_price) || extra.additional_price < 0) {
          return res.status(400).json({ success: false, message: "Each extra must have a valid non-negative additional price" });
        }
        extra.is_available = extra.is_available !== undefined ? Boolean(extra.is_available) : true;
      }
    }

    const food = new foodModel({
      name: req.body.name,
      description: req.body.description,
      price: req.body.price,
      category: req.body.category,
      ingredients: req.body.ingredients,
      is_available: req.body.is_available,
      preparation_time: req.body.preparation_time,
      daily_quantity: req.body.daily_quantity,
      cafeteria_id: req.body.cafeteria_id,
      discount_percentage: req.body.discount_percentage,
      is_discount_available: req.body.is_discount_available,
      public_discount_goal: req.body.public_discount_goal,
      image: imageUrl,
      is_menu_of_the_day: req.body.is_menu_of_the_day === 'true' || req.body.is_menu_of_the_day === true,
      available_days: availableDays,
      bastimentos: bastimentos,
      extras: extras, // Añadir extras a la comida
      fresco_incluido: fresco_incluido
    });

    await food.save();
    res.json({ success: true, message: "Food Added" });
  } catch (error) {
    console.error("Add Food Error:", error);
    res.status(500).json({ success: false, message: "Internal Server Error", error: error.message });
  }
};

export const getFoodsByCafeteria = async (req, res) => {
  try {
    const { cafeteria_id } = req.query;

    if (!cafeteria_id) {
      return res.status(400).json({
        success: false,
        message: 'Se requiere el ID de la cafetería'
      });
    }

    const foods = await foodModel.find({ cafeteria_id, is_available: true })
      .select('name price extras bastimentos daily_quantity is_available')
      .lean();

    res.json({
      success: true,
      count: foods.length,
      data: foods
    });
  } catch (error) {
    console.error('Error en getFoodsByCafeteria:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener las comidas',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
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
      price: req.body.price,
      category: req.body.category,
      ingredients: req.body.ingredients ? JSON.parse(req.body.ingredients) : [],
      is_available: req.body.is_available,
      preparation_time: req.body.preparation_time,
      daily_quantity: req.body.daily_quantity,
      discount_percentage: req.body.discount_percentage,
      is_discount_available: req.body.is_discount_available,
      public_discount_goal: req.body.public_discount_goal ? JSON.parse(req.body.public_discount_goal) : [],
      is_menu_of_the_day: req.body.is_menu_of_the_day === 'true' || req.body.is_menu_of_the_day === true,
      available_days: Array.isArray(req.body.available_days)
        ? req.body.available_days
        : typeof req.body.available_days === 'string'
          ? req.body.available_days.split(',').map(day => day.trim())
          : [],
      bastimentos: req.body.bastimentos ? JSON.parse(req.body.bastimentos) : [],
      fresco_incluido: req.body.fresco_incluido
      ? (Array.isArray(req.body.fresco_incluido)
          ? req.body.fresco_incluido
          : typeof req.body.fresco_incluido === "string"
            ? JSON.parse(req.body.fresco_incluido)
            : [])
      : [],
      extras: req.body.extras // Añadir Extras para actualización
        ? Array.isArray(req.body.extras)
          ? req.body.extras
          : typeof req.body.extras === 'string'
            ? JSON.parse(req.body.extras)
            : []
        : []
    };

    // Validar extras
    if (updateData.extras.length > 0) {
      for (const extra of updateData.extras) {
        if (!extra.name || typeof extra.name !== 'string') {
          return res.status(400).json({ success: false, message: "Each extra must have a valid name" });
        }
        if (extra.additional_price === undefined || isNaN(extra.additional_price) || extra.additional_price < 0) {
          return res.status(400).json({ success: false, message: "Each extra must have a valid non-negative additional price" });
        }
        extra.is_available = extra.is_available !== undefined ? Boolean(extra.is_available) : true;
      }
    }

    if (req.file) {
      // Validate file buffer
      if (!req.file.buffer || req.file.buffer.length === 0) {
        console.error("Empty file buffer received");
        return res.status(400).json({ success: false, message: "Uploaded file is empty" });
      }

      const food = await foodModel.findById(id);
      if (food?.image) {
        // Delete old image from Supabase
        const oldFilePath = food.image.split('/').slice(-2).join('/');
        const { error } = await supabase.storage
          .from('foods')
          .remove([oldFilePath]);
        if (error) {
          console.error("Supabase Delete Error:", error.message, error);
        }
      }

      // Upload new image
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
        console.error("Failed to retrieve public URL");
        return res.status(500).json({ success: false, message: "Failed to retrieve image URL" });
      }

      updateData.image = publicUrlData.publicUrl;
    }

    const updatedFood = await foodModel.findByIdAndUpdate(id, updateData, { new: true });

    if (!updatedFood) {
      return res.json({ success: false, message: "Comida no encontrada" });
    }

    res.json({ success: true, message: "Comida actualizada", data: updatedFood });
  } catch (error) {
    console.error("Update Food Error:", error);
    res.json({ success: false, message: "Error al actualizar la comida" });
  }
};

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
