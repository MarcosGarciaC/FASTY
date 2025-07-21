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
  const [userRole, setUserRole] = useState(null); // Add userRole state

  // Set user role from localStorage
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
      setUserRole(user?.role || null); // Set userRole
    }
    loadData();
  }, []);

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
  };

  const getTotalCartAmount = () => {
    let totalAmount = 0;
    for (const item in cartItems) {
      if (cartItems[item] > 0) {
        let itemInfo = food_list.find((product) => product._id === item);
        if (itemInfo) {
          const price =
            itemInfo.is_discount_available &&
            typeof itemInfo.discount_percentage === "number" &&
            itemInfo.discount_percentage > 0 &&
            itemInfo.discount_percentage <= 100 &&
            Array.isArray(itemInfo.public_discount_goal) &&
            userRole &&
            itemInfo.public_discount_goal.includes(userRole)
              ? itemInfo.price * (1 - itemInfo.discount_percentage / 100)
              : itemInfo.price;
          totalAmount += price * cartItems[item];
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
    userRole, // Add userRole to context
  };

  return (
    <StoreContext.Provider value={contextValue}>
      {props.children}
    </StoreContext.Provider>
  );
};

export default StoreContextProvider;