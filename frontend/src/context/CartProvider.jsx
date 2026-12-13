import { useState, useEffect, useContext } from 'react';
import api from '../services/api';
import { AuthContext } from './AuthContext';

import { CartContext } from './CartContext';

export const CartProvider = ({ children }) => {
  const [loadedCart, setCart] = useState(null);
  const { user } = useContext(AuthContext);

  const cart = user && loadedCart?.user_id === user.id ? loadedCart : null;

  const fetchCart = async () => {
    if (!user) {
      setCart(null);
      return;
    }
    try {
      const response = await api.get('/cart/');
      setCart(response.data);
    } catch (error) {
      console.error('Error fetching cart:', error);
    }
  };

  useEffect(() => {
    if (!user) return;
    let active = true;
    api.get('/cart/').then(({ data }) => {
      if (active) setCart(data);
    }).catch(error => console.error(error));
    return () => { active = false; };
  }, [user]);

  const addToCart = async (productId, quantity = 1, configuration = null) => {
    try {
      await api.post('/cart/add', { product_id: productId, quantity, configuration });
      await fetchCart();
    } catch (error) {
      console.error('Error adding to cart:', error);
    }
  };

  const removeFromCart = async (itemId) => {
    try {
      await api.delete(`/cart/remove/${itemId}`);
      await fetchCart();
    } catch (error) {
      console.error('Error removing from cart:', error);
    }
  };

  const clearCart = () => setCart(null);

  return (
    <CartContext.Provider value={{ cart, fetchCart, addToCart, removeFromCart, clearCart }}>
      {children}
    </CartContext.Provider>
  );
};
