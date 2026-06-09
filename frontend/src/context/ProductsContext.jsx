import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { PRODUCTS as mockProducts } from '../data/mockData';
import { api } from '../services/api';

const ProductsContext = createContext();

export function ProductsProvider({ children }) {
  const [products, setProducts] = useState(mockProducts);
  const [loading, setLoading] = useState(true);

  const reloadProducts = useCallback(async () => {
    try {
      const data = await api.getProducts();
      if (data && data.success && Array.isArray(data.products)) {
        setProducts(data.products);
      }
    } catch (err) {
      console.error('Failed to load products from DB, using mock fallback:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    reloadProducts();
  }, [reloadProducts]);

  return (
    <ProductsContext.Provider value={{ products, loading, reloadProducts }}>
      {children}
    </ProductsContext.Provider>
  );
}

export const useProducts = () => useContext(ProductsContext);
