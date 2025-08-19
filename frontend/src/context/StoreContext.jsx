// StoreContextProvider.jsx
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

  // Load initial data and cafeteria details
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

      // Fetch current cafeteria details if set
      if (currentCafeteria) {
        await fetchCafeteriaDetails(currentCafeteria);
      }
    }
    loadData();
  }, []);

  // Update cafeteria details when currentCafeteria changes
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
        console.error('Failed to fetch cafeteria details:', res.data.message);
        setPricePacking(0);
      }
    } catch (err) {
      console.error('Error fetching cafeteria details:', err);
      setPricePacking(0);
    }
  };

 
  const addToCart = (food_id, cafeteria_id) => {
    const foodInfo = food_list.find((item) => item._id === food_id);
    if (!foodInfo?.is_available) {
      alert("Este producto no está disponible.");
      return;
    }

    const quantityInCart = cartItems[food_id] || 0;
    if (quantityInCart >= foodInfo.daily_quantity) {
      alert("Ya alcanzaste la cantidad máxima disponible para este producto hoy.");
      return;
    }

    setCartItems((prev) => ({
      ...prev,
      [food_id]: quantityInCart + 1,
    }));

    // Update currentCafeteria if this is the first item
    if (Object.keys(cartItems).length === 0) {
      setCurrentCafeteria(cafeteria_id);
    }

    setOrderItems((prev) => {
      const existing = prev.find((item) => item.food_id === food_id);
      if (existing) {
        return prev.map((item) =>
          item.food_id === food_id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        return [...prev, { food_id, quantity: 1, cafeteria_id }];
      }
    });
  };

  
  const removeFromCart = (food_id) => {
    setCartItems((prev) => {
      const newQuantity = (prev[food_id] || 0) - 1;
      if (newQuantity <= 0) {
        const newCart = { ...prev };
        delete newCart[food_id];
        // Reset cafeteria if cart becomes empty
        if (Object.keys(newCart).length === 0) {
          setCurrentCafeteria(null); 
        }
        return newCart;
      }
      return { ...prev, [food_id]: newQuantity };
    });

    setOrderItems((prev) => {
      const existing = prev.find((item) => item.food_id === food_id);
      if (!existing) return prev;

      if (existing.quantity === 1) {
        return prev.filter((item) => item.food_id !== food_id);
      } else {
        return prev.map((item) =>
          item.food_id === food_id
            ? { ...item, quantity: item.quantity - 1 }
            : item
        );
      }
    });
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
  const deliveryType = localStorage.getItem('deliveryType') || 'in'; // Default a 'in' si no está definido

  for (const item in cartItems) {
    if (cartItems[item] > 0) {
      let itemInfo = food_list.find((product) => product._id === item);
      if (itemInfo) {
        const basePrice =
          itemInfo.is_discount_available &&
          typeof itemInfo.discount_percentage === "number" &&
          itemInfo.discount_percentage > 0 &&
          itemInfo.discount_percentage <= 100 &&
          Array.isArray(itemInfo.public_discount_goal) &&
          userRole &&
          itemInfo.public_discount_goal.includes(userRole)
            ? itemInfo.price * (1 - itemInfo.discount_percentage / 100)
            : itemInfo.price;

        // Add packing cost only if deliveryType is 'out' and category applies
        const packingCost = deliveryType === 'out' && applicableCategories.includes(itemInfo.category)
          ? pricePacking * cartItems[item]
          : 0;
        totalAmount += (basePrice * cartItems[item]) + packingCost;
      }
    }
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