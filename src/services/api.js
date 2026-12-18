const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8080";

export const TOKEN_KEY = "creamy_token";
export const SESION_EXPIRADA = "creamy:sesion-expirada";

export async function apiRequest(endpoint, options = {}) {
  const token = sessionStorage.getItem(TOKEN_KEY);

  const headers = {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let response;
  try {
    response = await fetch(`${API_URL}${endpoint}`, { ...options, headers });
  } catch {
    throw new Error("No se pudo conectar con el servidor. ¿Está levantado el backend?");
  }

  const text = await response.text();
  let data;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // Una página HTML (por ejemplo, un 502 de Nginx mientras arranca el backend) no se muestra tal cual
    data = text.trimStart().startsWith("<")
      ? { message: `El servidor no está disponible en este momento (error ${response.status}). Intenta de nuevo en unos segundos.` }
      : { message: text };
  }

  // Token vencido o inválido: se cierra la sesión (salvo en el propio login)
  if (response.status === 401 && token && !endpoint.startsWith("/auth/login")) {
    window.dispatchEvent(new Event(SESION_EXPIRADA));
  }

  if (!response.ok) {
    // Los microservicios mandan { error: "Bad Request", message: "detalle" }; el gateway y auth mandan { error: "detalle" }
    const detalle = data?.message || data?.error;
    throw new Error(detalle || `Error ${response.status}`);
  }

  return data;
}
