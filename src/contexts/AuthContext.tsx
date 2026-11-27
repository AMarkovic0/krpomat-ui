
import React, { createContext, useContext, useState, useCallback, useEffect } from "react";
import { login as login_api } from "../api";
import { TOKEN } from '../utils';

type User = {
  id: string;
  email: string;
  role: "admin" | "user";
};

type AuthContextType = {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isAdmin: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);

  // Initialize user state from localStorage when component mounts
  useEffect(() => {
    const isAuth = localStorage.getItem("isAuth") === "true";
    const username = localStorage.getItem("username");
    const token = localStorage.getItem(TOKEN());

    if (isAuth && username && token) {
      setUser({
        id: String(Date.now()), // We don't have the actual ID stored, so generate one
        email: username,
        role: username === "admin" ? "admin" : "user"
      });
    } else {
      localStorage.setItem("isAuth", "false");
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    try {
      const data = await login_api(email, password);

      if (!data?.token || !data?.username) {
        localStorage.setItem("isAuth", "false");
        localStorage.removeItem(TOKEN());
        localStorage.removeItem("username");
        setUser(null);
        throw new Error("Invalid credentials");
      }

      localStorage.setItem("isAuth", "true");
      localStorage.setItem("username", data.username);
      localStorage.setItem(TOKEN(), data.token);

      setUser({
        id: data.id || String(Date.now()), // Generate an ID if none provided
        email: data.username,
        role: data.username === "admin" ? "admin" : "user"
      });
    } catch (error) {
      localStorage.setItem("isAuth", "false");
      localStorage.removeItem(TOKEN());
      localStorage.removeItem("username");
      setUser(null);
      throw error;
    }
  }, []);

  const logout = useCallback(() => {
    localStorage.setItem("isAuth", "false");
    localStorage.removeItem(TOKEN());
    localStorage.removeItem("username");
    setUser(null);
  }, []);

  const isAdmin = user?.role === "admin";

  return (
    <AuthContext.Provider value={{ user, login, logout, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
