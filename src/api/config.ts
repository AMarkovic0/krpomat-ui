export const isProd = () => process.env.NODE_ENV === "production";

export const HOST = isProd()
  ? (typeof window !== "undefined" ? `${window.location.origin}/api/v1` : "https://app.krpomat.rs:443/api/v1")
  : "http://localhost:5000/api/v1";

export const getAuthConfig = (token: string, method: string = 'get') => ({
  method,
  maxBodyLength: Infinity,
  headers: {
    'Authorization': 'Bearer ' + token,
    'X-HTTP-Method-Override': 'GET',
    'Content-Type': 'application/json'
  }
});