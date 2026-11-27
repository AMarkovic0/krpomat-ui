import axios from 'axios';
import { HOST, getAuthConfig } from './config';
import { TOKEN } from '../utils';
import { handle401 } from './auth';

export interface Product {
  key: string;
  name: string;
  category?: string;
  price: number;
}

export const getProducts = async (): Promise<Product[]> => {
  const token = localStorage.getItem(TOKEN());
  const config = {
    ...getAuthConfig(token!),
    url: HOST + '/Products'
  };

  try {
    const { data } = await axios.request(config);
    return data;
  } catch (error) {
    handle401(error);
    return [];
  }
};

export const addProduct = async (
  name: string,
  key: string,
  price: number,
  category: string = ''
) => {
  const token = localStorage.getItem(TOKEN());
  const config = {
    ...getAuthConfig(token!, 'post'),
    url: HOST + '/AddProduct',
    data: { name, key, price: Math.round(price), category }
  };

  try {
    const { data } = await axios.request(config);
    return data;
  } catch (error) {
    return { error: error.response?.data?.message || 'Failed to add product' };
  }
};

export const editProduct = async (
  name: string,
  key: string,
  price: number,
  category?: string
) => {
  const token = localStorage.getItem(TOKEN());
  const config = {
    ...getAuthConfig(token!, 'put'),
    url: HOST + '/EditProduct',
    data: { name, key, price: Math.round(price), ...(category !== undefined ? { category } : {}) }
  };

  try {
    const { data } = await axios.request(config);
    return data;
  } catch (error) {
    return { error: error.response?.data?.message || 'Failed to edit product' };
  }
};

export const batchUpsertProducts = async (
  products: Array<{ key: string; name?: string; category?: string; price: number }>
) => {
  const token = localStorage.getItem(TOKEN());
  const config = {
    ...getAuthConfig(token!, 'post'),
    url: HOST + '/BatchUpsertProducts',
    data: products.map((p) => ({
      key: p.key.trim(),
      name: p.name?.trim() || undefined,
      category: p.category?.trim() ?? '',
      price: Math.max(0, Math.round(p.price || 0)),
    })),
  };

  try {
    const { data } = await axios.request(config);
    return data ?? { success: true };
  } catch (error) {
    handle401(error);
    return { error: error.response?.data?.message || 'Failed to save products' };
  }
};

export const deleteProduct = async (id: string) => {
  const token = localStorage.getItem(TOKEN());
  const config = {
    ...getAuthConfig(token!, 'delete'),
    url: HOST + '/DeleteProduct',
    data: { key: id }
  };

  try {
    const { data } = await axios.request(config);
    return data;
  } catch (error) {
    return { error: error.response?.data?.message || 'Failed to delete product' };
  }
};
