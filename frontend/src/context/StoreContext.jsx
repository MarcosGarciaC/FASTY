import { createContext, useEffect, useState } from "react";
import axios from "axios";

export const StoreContext = createContext(null);

const StoreContextProvider = (props) => {
  const [cartItems, setCartItems] = useState({});
  const url = import.meta.env.VITE_API_BASE_URL;
  const [token, setToken] = useState("");
  const [food_list, setFoodList] = useState([]);
  const [cafetinList, setCafetinList] = useState([]);
  const [orderItems, setOrderItems] = useState([]);
  const [userRole, setUserRole] = useState(null);
  const [currentCafeteria, setCurrentCafeteria] = useState(() => localStorage.getItem('currentCafeteria') || null);
  const [pricePacking, setPricePacking] = useState(0);

  useEffect(() => {
    async function loadData() {
      await fetchFoodList();
      await fetchCafetines();
      if (localStorage.getItem("token")) {
        setToken(localStorage.getItem("token"));
      }
      const user = localStorage.getItem("user")
        ? JSON.parse(localStorage.getItem("user"))
        : null;
      setUserRole(user?.role || null);
      if (currentCafeteria) {
        await fetchCafeteriaDetails(currentCafeteria);
      }
    }
    loadData();
  }, []);

  useEffect(() => {
    if (currentCafeteria) {
      fetchCafeteriaDetails(currentCafeteria);
      localStorage.setItem('currentCafeteria', currentCafeteria);
    } else {
      setPricePacking(0);
      localStorage.removeItem('currentCafeteria');
    }
  }, [currentCafeteria]);

  const fetchCafeteriaDetails = async (cafeteriaId) => {
    try {
      const res = await axios.get(`${url}/api/cafetin/${cafeteriaId}`);
      if (res.data.success && res.data.data) {
        setPricePacking(res.data.data.price_packing || 0);
      } else {
        setPricePacking(0);
      }
    } catch (err) {
      setPricePacking(0);
    }
  };

  const addToCart = (food_id, cafeteria_id, bastimento = null, additional_price = 0, selected_extras = []) => {
    const foodInfo = food_list.find((item) => item._id === food_id);
    if (!foodInfo?.is_available) {
      alert("Este producto no está disponible.");
      return;
    }

    if (currentCafeteria && currentCafeteria !== cafeteria_id) {
      alert("¡Configuración inválida! Se detectaron productos de múltiples cafeterías.");
      return;
    }

    const key = `${food_id}:${bastimento || 'none'}`;
    const currentItem = cartItems[key];
    const newQuantity = (currentItem?.quantity || 0) + 1;

    if (newQuantity > foodInfo.daily_quantity) {
      alert("Ya alcanzaste la cantidad máxima disponible para este producto hoy.");
      return;
    }

    setCartItems((prev) => ({
      ...prev,
      [key]: {
        food_id,
        quantity: newQuantity,
        bastimento,
        cafeteria_id,
        additional_price,
        selected_extras: currentItem
          ? [...new Set([...currentItem.selected_extras, ...selected_extras])]
          : selected_extras,
      },
    }));

    if (!currentCafeteria) setCurrentCafeteria(cafeteria_id);

    setOrderItems((prev) => {
      const existing = prev.find((item) => item.food_id === food_id && item.bastimento === bastimento);
      if (existing) {
        return prev.map((item) =>
          item.food_id === food_id && item.bastimento === bastimento
            ? { ...item, quantity: item.quantity + 1, selected_extras: [...new Set([...item.selected_extras, ...selected_extras])] }
            : item
        );
      } else {
        return [...prev, { food_id, quantity: 1, cafeteria_id, bastimento, additional_price, selected_extras }];
      }
    });
  };

  const removeFromCart = (food_id, bastimento = null) => {
    const key = `${food_id}:${bastimento || 'none'}`;
    const currentItem = cartItems[key];
    if (!currentItem) return;

    const newQuantity = currentItem.quantity - 1;
    if (newQuantity <= 0) {
      setCartItems((prev) => {
        const newCart = { ...prev };
        delete newCart[key];
        if (Object.keys(newCart).length === 0) setCurrentCafeteria(null);
        return newCart;
      });
      setOrderItems((prev) => prev.filter((item) => !(item.food_id === food_id && item.bastimento === bastimento)));
    } else {
      setCartItems((prev) => ({
        ...prev,
        [key]: { ...prev[key], quantity: newQuantity },
      }));
      setOrderItems((prev) => prev.map((item) =>
        item.food_id === food_id && item.bastimento === bastimento
          ? { ...item, quantity: item.quantity - 1 }
          : item
      ));
    }
  };

  const clearCart = () => {
    setCartItems({});
    setOrderItems([]);
    setCurrentCafeteria(null);
    setPricePacking(0);
  };

  const getTotalCartAmount = () => {
    let totalAmount = 0;
    const applicableCategories = ['Desayuno', 'Almuerzo', 'Ensalada', 'Combo'];
    const deliveryType = localStorage.getItem('deliveryType') || 'in';

    for (const key in cartItems) {
      const entry = cartItems[key];
      const foodInfo = food_list.find((product) => product._id === entry.food_id);
      if (!foodInfo) continue;

      let basePrice = foodInfo.price + (entry.additional_price || 0);
      if (
        foodInfo.is_discount_available &&
        foodInfo.discount_percentage > 0 &&
        foodInfo.discount_percentage <= 100 &&
        Array.isArray(foodInfo.public_discount_goal) &&
        userRole &&
        foodInfo.public_discount_goal.includes(userRole)
      ) {
        basePrice *= (1 - foodInfo.discount_percentage / 100);
      }
      const extraCost = (foodInfo.extra_price || 0) * (entry.selected_extras?.length || 0);
      const packingCost = deliveryType === 'out' && applicableCategories.includes(foodInfo.category)
        ? pricePacking * entry.quantity
        : 0;

      totalAmount += (basePrice + extraCost) * entry.quantity + packingCost;
    }
    return totalAmount;
  };

  const fetchFoodList = async () => {
    const response = await axios.get(`${url}/api/food/list`);
    setFoodList(response.data.data);
  };

  const fetchCafetines = async () => {
    try {
      const response = await axios.get(`${url}/api/cafetin/list`);
      setCafetinList(response.data.data);
    } catch (error) {
      console.error("Error fetching cafetines:", error);
    }
  };

  const contextValue = {
    food_list,
    cartItems,
    setCartItems,
    addToCart,
    removeFromCart,
    clearCart,
    getTotalCartAmount,
    url,
    token,
    setToken,
    cafetinList,
    orderItems,
    userRole,
    currentCafeteria,
    setCurrentCafeteria, // Añadido para permitir cambios desde otros componentes
    pricePacking,
  };

  return (
    <StoreContext.Provider value={contextValue}>
      {props.children}
    </StoreContext.Provider>
  );
};

export default StoreContextProvider;