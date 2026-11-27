
import axios from 'axios';
import { HOST, getAuthConfig } from './config';
import { TOKEN } from '../utils';
import { redirectToLogin } from '../utils/navigation';

export const login = async (username: string, password: string) => {
  const { data } = await axios.post(HOST + "/login", { username, password });
  if (!data?.token) {
    localStorage.setItem("isAuth", "false");
    throw new Error("Invalid credentials");
  }
  return data;
};

export const refresh = async (username: string, token: string) => {
  try {
    const { data } = await axios.post(HOST + "/refresh", { username, token });
    return data;
  } catch (error) {
    return {};
  }
};

export async function handle401(error: any) {
  if (!error?.response || error.response.status !== 401) return;

  const usr = localStorage.getItem("username");
  const token = localStorage.getItem(TOKEN());

  if (usr && token) {
    const refreshed = await refresh(usr, token);
    if (refreshed?.token) {
      localStorage.setItem(TOKEN(), refreshed.token);
      return;
    }
  }

  localStorage.setItem("isAuth", "false");
  localStorage.removeItem(TOKEN());
  localStorage.removeItem("username");
  redirectToLogin();
}
