const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

export async function apiRequest(endpoint, options = {}) {
  const token = sessionStorage.getItem("creamy_token");

  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  // Limpia sesión de sessionStorage si el token expiró o fue rechazado (excepto al fallar login)
  if (response.status === 401 && !endpoint.includes("/auth/login")) {
    sessionStorage.removeItem("creamy_token");
    sessionStorage.removeItem("usuarioActivo");
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    throw new Error(data?.error || data?.message || `Error ${response.status}`);
  }

  return data;
}