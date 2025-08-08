import React, { useContext, useState, useEffect } from 'react';
import './FoodDisplay.css';
import { StoreContext } from '../../context/StoreContext';
import FoodItem from '../FoodItem/FoodItem';
import DiscountCarrusel from '../DiscountCarrusel/DiscountCarrusel';
import ComboCarrusel from '../ComboCarrusel/ComboCarrusel';
import FDayCarrusel from '../FDayCarrusel/FDayCarrusel';

const FoodDisplay = ({ cafeteriaId }) => {
  const { food_list, userRole } = useContext(StoreContext);
  const [selectedCategories, setSelectedCategories] = useState(['Menú']);
  const [searchTerm, setSearchTerm] = useState('');

  // Obtener usuario del localStorage
  const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;
  const userRoleFromStorage = user?.role || null;
  const isLoggedIn = !!user;

  useEffect(() => {
    if (cafeteriaId !== "All") {
      setSelectedCategories(['Menú']);
      setSearchTerm('');
    }
  }, [cafeteriaId]);

  if (cafeteriaId === "All") {
    return (
      <div className='food-display' id='food-display'>
        <p>SELECCIONA UNA CAFETERIA PARA VER SU MENÚ.</p>
      </div>
    );
  }

  // Define a logical order for categories
  const categoryOrder = ['Menú', 'Desayuno','Almuerzo', 'Combo', 'Reposteria', 'Snack', 'Bebida', 'Uncategorized'];
  const availableCategories = [...new Set(
    food_list
      .filter(item => item.cafeteria_id === cafeteriaId)
      .map(item => item.category || 'Uncategorized')
  )].filter(category => categoryOrder.includes(category));

  // Sort categories based on the defined order
  const desktopCategories = availableCategories.sort((a, b) => 
    categoryOrder.indexOf(a) - categoryOrder.indexOf(b)
  );

  const handleCategoryChange = (category) => {
    if (category === 'Menú') {
      setSelectedCategories(['Menú']);
    } else {
      setSelectedCategories(prev => {
        const newSelection = prev.includes(category)
          ? prev.filter(cat => cat !== category && cat !== 'Menú')
          : [...prev.filter(cat => cat !== 'Menú'), category];
        return newSelection.length === 0 ? ['Menú'] : newSelection;
      });
    }
  };

  const filteredFoodList = food_list.filter(item =>
    item.cafeteria_id === cafeteriaId &&
    (selectedCategories.includes('Menú') || selectedCategories.includes(item.category || 'Uncategorized')) &&
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) &&
    item.is_available
  );

  const foodByCategory = filteredFoodList.reduce((acc, item) => {
    const category = item.category || 'Uncategorized';
    if (!acc[category]) {
      acc[category] = [];
    }
    acc[category].push(item);
    return acc;
  }, {});

  // Check if carousels have content
  const showCarousels = isLoggedIn && selectedCategories.includes('Menú');

  // DiscountCarrusel logic
  const hasDiscounts = food_list.some(
    (food) =>
      food.is_discount_available &&
      food.cafeteria_id === cafeteriaId &&
      food.discount_percentage > 0 &&
      Array.isArray(food.public_discount_goal) &&
      (userRoleFromStorage ? food.public_discount_goal.includes(userRoleFromStorage) : false)
  );

  // ComboCarrusel logic
  const hasCombos = food_list.some(
    (item) => item.category === 'Combo' && item.cafeteria_id === cafeteriaId
  );

  // FDayCarrusel logic
  const days = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
  const today = days[new Date().getDay()];
  const hasFDay = food_list.some((item) => {
    const isFDayForCafeteria = item.cafeteria_id === cafeteriaId;
    const isAvailableToday = 
      (item.available_days && item.available_days.length > 0 && item.available_days.includes(today)) ||
      (item.is_menu_of_the_day && (item.available_days.length === 0 || !item.available_days));
    return isFDayForCafeteria && isAvailableToday;
  });

  return (
    <div className='food-display' id='food-display'>
      <div className='food-display-container'>
        <div className='food-display-filter'>
          <h3>Filtros por Categoría</h3>
          {desktopCategories.length > 0 ? (
            desktopCategories.map((category, index) => (
              <label key={index} className='filter-checkbox desktop-only'>
                <input
                  type='checkbox'
                  checked={selectedCategories.includes(category)}
                  onChange={() => handleCategoryChange(category)}
                />
                <span>{category}</span>
              </label>
            ))
          ) : (
            <p>No hay categorías disponibles.</p>
          )}
          <div className='food-display-filter-mobile mobile-only'>
            {desktopCategories.length > 0 ? (
              <>
                <span
                  className={`filter-menu ${selectedCategories.includes('Menú') ? 'selected' : ''}`}
                  onClick={() => handleCategoryChange('Menú')}
                >
                  Menú
                </span>
                <span className='filter-separator'>|</span>
                {desktopCategories.filter(cat => cat !== 'Menú').map((category, index) => (
                  <span
                    key={index}
                    className={`filter-item ${selectedCategories.includes(category) ? 'selected' : ''}`}
                    onClick={() => handleCategoryChange(category)}
                  >
                    {category}
                  </span>
                ))}
              </>
            ) : (
              <p>No hay categorías disponibles.</p>
            )}
          </div>
        </div>
        <div className='food-display-content'>
          {showCarousels && hasFDay && <FDayCarrusel cafeteriaId={cafeteriaId} />}
          {showCarousels && hasDiscounts && <DiscountCarrusel cafeteriaId={cafeteriaId} />}
          {showCarousels && hasCombos && <ComboCarrusel cafeteriaId={cafeteriaId} />}
          {Object.keys(foodByCategory).length === 0 ? (
            <p>No hay elementos disponibles en este cafetín.</p>
          ) : (
            Object.keys(foodByCategory).sort((a, b) => 
              categoryOrder.indexOf(a) - categoryOrder.indexOf(b)
            ).map((category, index) => (
              <div key={index} className='food-display-category'>
                <h3 className='food-display-category-title'>{category}</h3>
                <div className='food-display-list'>
                  {foodByCategory[category].map((item, itemIndex) => (
                    <FoodItem
                      key={itemIndex}
                      id={item._id}
                      name={item.name}
                      description={item.description}
                      price={item.price}
                      image={item.image}
                      rating={item.rating}
                      cafeteria_id={item.cafeteria_id}
                      discount={
                        isLoggedIn && 
                        item.is_discount_available && 
                        item.public_discount_goal?.includes(userRoleFromStorage)
                          ? {
                              amount: item.discount_percentage,
                              targets: item.public_discount_goal
                            }
                          : null
                      }
                      preparation_time={item.preparation_time} // Pass preparation_time
                    />
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default FoodDisplay;