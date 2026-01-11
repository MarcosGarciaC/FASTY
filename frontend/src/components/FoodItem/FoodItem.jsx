import React, { useContext, useState, useRef, useEffect } from 'react';
import './FoodItem.css';
import "https://kit.fontawesome.com/ce8be9cf0b.js";
import { StoreContext } from '../../context/StoreContext';
import { AuthContext } from '../../context/AuthContext';

const FoodItem = ({
  id,
  name,
  price,
  description,
  image,
  rating,
  cafeteria_id,
  discount,
  preparation_time,
  isCafeteriaOpen
}) => {
  const { cartItems, addToCart, removeFromCart, food_list, orderItems } = useContext(StoreContext);
  const { auth } = useContext(AuthContext);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showToggleButton, setShowToggleButton] = useState(false);
  const descriptionRef = useRef(null);
  const [showBastimentoModal, setShowBastimentoModal] = useState(false);
  const [selectedBastimento, setSelectedBastimento] = useState(null);
  const [showFrescoModal, setShowFrescoModal] = useState(false);
  const [selectedFresco, setSelectedFresco] = useState(null);
  const modalRef = useRef(null);

  const currentCafeteriaId = orderItems.length > 0 ? orderItems[0].cafeteria_id : null;
  const isOtherCafeteria = currentCafeteriaId && currentCafeteriaId !== cafeteria_id;

  const foodInfo = food_list.find(item => item._id === id);
  const isAvailable = foodInfo?.is_available;
  const bastimentos = foodInfo?.bastimentos || [];
  const frescos = foodInfo?.fresco_incluido || [];

  // 🔹 Cantidad total de este producto en el carrito (sumando todos los bastimentos y frescos)
  const totalQuantity = Object.keys(cartItems)
    .filter(key => key.startsWith(id + ":"))
    .reduce((sum, key) => sum + (cartItems[key]?.quantity || 0), 0);

  const remainingQty = foodInfo?.daily_quantity - totalQuantity;

  const hasDiscount = discount && discount.amount && discount.targets;
  const userRole = auth?.user?.role;
  const appliesToUser = auth.isAuthenticated && userRole && discount?.targets?.includes(userRole);
  const showDiscount = hasDiscount && (appliesToUser || !auth.isAuthenticated);

  const isDisabled = isOtherCafeteria || !isAvailable || remainingQty <= 0 || !isCafeteriaOpen;

  const handleAdd = () => {
    if (isDisabled) return;
    if (bastimentos.length > 0) {
      setShowBastimentoModal(true);
      document.body.classList.add('modal-open');
      setTimeout(() => {
        if (modalRef.current) {
          modalRef.current.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
          });
        }
      }, 50);
    } else if (frescos.length > 0) {
      setShowFrescoModal(true);
      document.body.classList.add('modal-open');
      setTimeout(() => {
        if (modalRef.current) {
          modalRef.current.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
          });
        }
      }, 50);
    } else {
      addToCart(id, cafeteria_id);
    }
  };

  const handleConfirmBastimento = () => {
    if (selectedBastimento) {
      const bastimento = bastimentos.find(b => b.name === selectedBastimento);
      if (frescos.length > 0) {
        setShowBastimentoModal(false);
        setTimeout(() => {
          setShowFrescoModal(true);
          document.body.classList.add('modal-open');
          if (modalRef.current) {
            modalRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
          }
        }, 50);
      } else {
        addToCart(id, cafeteria_id, selectedBastimento, bastimento?.additional_price || 0);
        setShowBastimentoModal(false);
        setSelectedBastimento(null);
        document.body.classList.remove('modal-open');
      }
    }
  };

  const handleConfirmFresco = () => {
    if (selectedFresco) {
      const bastimento = selectedBastimento ? bastimentos.find(b => b.name === selectedBastimento) : null;

      addToCart(
        id,
        cafeteria_id,
        selectedBastimento,
        bastimento?.additional_price || 0,
        1,
        [],
        selectedFresco // Pasa solo el nombre del fresco como string
      );

      // Limpiar estado después de agregar
      setShowFrescoModal(false);
      setSelectedFresco(null);
      setSelectedBastimento(null);
      document.body.classList.remove('modal-open');
    }
  };

  const handleRemoveFromCart = () => {
    const itemKeys = Object.keys(cartItems).filter((key) => key.startsWith(`${id}:`));
    if (itemKeys.length > 0) {
      const key = itemKeys[0]; // Selecciona la primera clave (ajusta si necesitas lógica específica)
      const [, bastimento, fresco] = key.split(':');
      removeFromCart(id, bastimento === 'none' ? null : bastimento, fresco === 'none' ? null : fresco);
    }
  };

  const handleCloseModal = () => {
    setShowBastimentoModal(false);
    setShowFrescoModal(false);
    setSelectedBastimento(null);
    setSelectedFresco(null);
    document.body.classList.remove('modal-open');
  };

  useEffect(() => {
    const checkOverflow = () => {
      if (descriptionRef.current && description) {
        const element = descriptionRef.current;
        const temp = document.createElement('div');
        temp.style.cssText = getComputedStyle(element).cssText;
        temp.style.height = 'auto';
        temp.style.maxHeight = 'none';
        temp.style.webkitLineClamp = 'unset';
        temp.style.overflow = 'visible';
        temp.style.display = 'block';
        temp.style.position = 'absolute';
        temp.style.visibility = 'hidden';
        temp.style.width = element.offsetWidth + 'px';
        temp.textContent = description;
        
        document.body.appendChild(temp);
        const fullHeight = temp.offsetHeight;
        document.body.removeChild(temp);
        
        const originalStyle = {
          webkitLineClamp: element.style.webkitLineClamp,
          overflow: element.style.overflow,
          display: element.style.display
        };
        
        element.style.display = '-webkit-box';
        element.style.webkitLineClamp = '2';
        element.style.overflow = 'hidden';
        
        const truncatedHeight = element.offsetHeight;
        
        if (isExpanded) {
          element.style.webkitLineClamp = originalStyle.webkitLineClamp || 'unset';
          element.style.overflow = originalStyle.overflow || 'visible';
          element.style.display = originalStyle.display || 'block';
        }
        
        const computedStyle = getComputedStyle(element);
        const lineHeight = parseFloat(computedStyle.lineHeight) || parseFloat(computedStyle.fontSize) * 1.4;
        const heightDifference = fullHeight - truncatedHeight;
        const minimumDifference = lineHeight;

        setShowToggleButton(heightDifference > minimumDifference || isExpanded);
      }
    };

    const timeoutId = setTimeout(checkOverflow, 10);
    const handleResize = () => {
      setTimeout(checkOverflow, 100);
    };
    
    window.addEventListener('resize', handleResize);
    
    return () => {
      clearTimeout(timeoutId);
      window.removeEventListener('resize', handleResize);
      document.body.classList.remove('modal-open');
    };
  }, [description, isExpanded]);

  return (
    <div className='food-item'>
      <div className='food-item-img-container'>
        {image ? (
          <img className='food-item-image' src={image} alt={name} />
        ) : (
          <p className='no-image'>No image available</p>
        )}
        <div className='add_minus-icons'>
          {totalQuantity === 0 ? (
            <i
              className={`fa-solid fa-plus ${isDisabled ? 'disabled' : ''}`}
              onClick={handleAdd}
              title={
                !isCafeteriaOpen
                  ? "Este cafetín está cerrado actualmente."
                  : !isAvailable
                  ? "Este producto no está disponible."
                  : remainingQty <= 0
                  ? "Ya alcanzaste la cantidad máxima disponible para hoy."
                  : isOtherCafeteria
                  ? "Comida no disponible."
                  : "Agregar al carrito"
              }
              style={{
                cursor: isDisabled ? 'not-allowed' : 'pointer',
                opacity: isDisabled ? 0.5 : 1
              }}
            ></i>
          ) : (
            <div className='food-item-counter'>
              <i
                className="fa-solid fa-minus"
                onClick={handleRemoveFromCart}
              ></i>
              <p className='item-count'>{totalQuantity}</p>
              <i
                className={`fa-solid fa-plus ${isDisabled ? 'disabled' : ''}`}
                onClick={handleAdd}
                style={{
                  cursor: isDisabled ? 'not-allowed' : 'pointer',
                  opacity: isDisabled ? 0.5 : 1
                }}
              ></i>
            </div>
          )}
        </div>
        {showDiscount && (
          <div className={`discount-badge ${appliesToUser || !auth.isAuthenticated ? 'highlight' : ''}`}>
            <span>{discount.amount}% OFF</span>
          </div>
        )}
      </div>
      <div className="food-item-info">
        <div className="food-item-name-rating">
          <h3 className="food-item-name">
            {name}
            {preparation_time > 0 && (
              <small className="prep-time"> ({preparation_time} min)</small>
            )}
          </h3>
        </div>
        <p 
          ref={descriptionRef}
          className={`food-item-desc ${!isExpanded ? 'food-item-desc-truncated' : ''}`}
        >
          {description}
        </p>
        {showToggleButton && (
          <button
            className="show-more-link"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? 'Mostrar menos' : 'Mostrar más'}
          </button>
        )}
        <p className="food-item-price" translate="no">
          {showDiscount && (appliesToUser || !auth.isAuthenticated) ? (
            <>
              <span className="original-price">
                <span className="currency-symbol" translate="no">&#67;&#36;</span>{price.toFixed(2)}
              </span>{' '}
              <span className="discounted-price">
                <span className="currency-symbol" translate="no">&#67;&#36;</span>{(price * (1 - discount.amount / 100)).toFixed(2)}
              </span>
            </>
          ) : (
            <>
              <span className="currency-symbol" translate="no">&#67;&#36;</span>{price.toFixed(2)}
            </>
          )}
        </p> 
      </div>
      {showBastimentoModal && (
        <div className="bastimento-modal-overlay">
          <div className="bastimento-modal-content" ref={modalRef} onClick={(e) => e.stopPropagation()}>
            <button 
              className="modal-close-button" 
              onClick={handleCloseModal}
              aria-label="Cerrar modal"
            >
              <i className="fa-solid fa-times"></i>
            </button>
            <h3>Seleccione un bastimento para {name}</h3>
            <p>Solo puede seleccionar uno.</p>
            <div className="bastimento-options">
              {bastimentos.filter(b => b.is_available).map((b, index) => (
                <label key={index} className="bastimento-option">
                  <input
                    type="radio"
                    name="bastimento"
                    value={b.name}
                    checked={selectedBastimento === b.name}
                    onChange={(e) => setSelectedBastimento(e.target.value)}
                    aria-label={`Seleccionar ${b.name}`}
                  />
                  <span className="bastimento-label">{b.name}</span>
                  {b.additional_price > 0 && (
                    <span className="bastimento-price"> (+&#67;&#36;{b.additional_price.toFixed(2)})</span>
                  )}
                </label>
              ))}
              {bastimentos.filter(b => b.is_available).length === 0 && (
                <p className="no-bastimentos">No hay bastimentos disponibles.</p>
              )}
            </div>
            <div className="modal-buttons">
              <button
                disabled={!selectedBastimento}
                onClick={handleConfirmBastimento}
                className="modal-confirm-button"
              >
                Continuar
              </button>
              <button
                onClick={handleCloseModal}
                className="modal-cancel-button"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
      {showFrescoModal && (
        <div className="fresco-modal-overlay">
          <div className="fresco-modal-content" ref={modalRef} onClick={(e) => e.stopPropagation()}>
            <button 
              className="modal-close-button" 
              onClick={handleCloseModal}
              aria-label="Cerrar modal"
            >
              <i className="fa-solid fa-times"></i>
            </button>
            <h3>Seleccione un fresco para {name}</h3>
            <p>Solo puede seleccionar uno.</p>
            <div className="fresco-options">
              {frescos.map((f, index) => (
                <label key={index} className="fresco-option">
                  <input
                    type="radio"
                    name="fresco"
                    value={f.name}
                    checked={selectedFresco === f.name}
                    onChange={(e) => setSelectedFresco(e.target.value)}
                    aria-label={`Seleccionar ${f.name}`}
                  />
                  <span className="fresco-label">{f.name}</span>
                </label>
              ))}
              {frescos.length === 0 && (
                <p className="no-frescos">No hay frescos disponibles.</p>
              )}
            </div>
            <div className="modal-buttons">
              <button
                disabled={!selectedFresco}
                onClick={handleConfirmFresco}
                className="modal-confirm-button"
              >
                Agregar al carrito
              </button>
              <button
                onClick={handleCloseModal}
                className="modal-cancel-button"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default FoodItem;