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
      // Limpiar cartItems y localStorage al iniciar
      setCartItems({});
      localStorage.removeItem('orderCartItems');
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

  const addToCart = (food_id, cafeteria_id, bastimento = null, additional_price = 0, quantity = 1, selectedExtras = []) => {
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
    const newQuantity = currentItem ? currentItem.quantity + quantity : quantity;

    if (newQuantity > foodInfo.daily_quantity) {
      alert("Ya alcanzaste la cantidad máxima disponible para este producto hoy.");
      return;
    }

    console.log(`Adding to cart: food_id=${food_id}, bastimento=${bastimento}, quantity=${quantity}`); // Depuración
    setCartItems((prev) => ({
      ...prev,
      [key]: {
        food_id,
        quantity: newQuantity,
        bastimento: bastimento || null, // Asegurar que bastimento sea null si no se selecciona
        cafeteria_id,
        additional_price,
        selectedExtras
      }
    }));

    if (!currentCafeteria) setCurrentCafeteria(cafeteria_id);

    setOrderItems((prev) => {
      const existing = prev.find((item) => item.food_id === food_id && item.bastimento === bastimento);
      if (existing) {
        return prev.map((item) =>
          item.food_id === food_id && item.bastimento === bastimento
            ? { ...item, quantity: item.quantity + quantity, additional_price, selectedExtras }
            : item
        );
      } else {
        return [...prev, { food_id, quantity, cafeteria_id, bastimento: bastimento || null, additional_price, selectedExtras }];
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
        [key]: { ...prev[key], quantity: newQuantity }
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

      const extraPrice = (entry.selectedExtras || []).reduce((sum, extra) => sum + (extra.price || 0), 0); // Suma de extras
      const bastimentoCost = entry.bastimento ? 5 : 0; // Costo fijo de bastimento
      const basePrice = foodInfo.price + extraPrice + bastimentoCost; // Precio base + extras + bastimento
      const packingCost = deliveryType === 'out' && applicableCategories.includes(foodInfo.category)
        ? pricePacking * entry.quantity
        : 0;

      totalAmount += basePrice * entry.quantity + packingCost;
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
    pricePacking,
  };

  return (
    <StoreContext.Provider value={contextValue}>
      {props.children}
    </StoreContext.Provider>
  );
};

export default StoreContextProvider;