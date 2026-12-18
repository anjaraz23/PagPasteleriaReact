import { apiRequest } from "./api";

const lista = (data, ...claves) => {
  for (const c of claves) if (Array.isArray(data?._embedded?.[c])) return data._embedded[c];
  if (Array.isArray(data)) return data;
  return [];
};

// AUTH
export const authService = {
  login: (credenciales) =>
    apiRequest("/auth/login", {
      method: "POST",
      body: JSON.stringify(credenciales),
    }),

  register: (datosUsuario) =>
    apiRequest("/auth/register", {
      method: "POST",
      body: JSON.stringify(datosUsuario),
    }),
};

// USUARIOS (solo admin)
export const usuarioService = {
  obtenerTodos: () => apiRequest("/auth/usuarios"),

  crear: (usuario) =>
    apiRequest("/auth/usuarios", {
      method: "POST",
      body: JSON.stringify(usuario),
    }),

  actualizar: (id, usuario) =>
    apiRequest(`/auth/usuarios/${id}`, {
      method: "PUT",
      body: JSON.stringify(usuario),
    }),

  eliminar: (id) =>
    apiRequest(`/auth/usuarios/${id}`, {
      method: "DELETE",
    }),
};

// PRODUCTOS
export const productoService = {
  obtenerTodos: async () => lista(await apiRequest("/productos"), "productoList", "productos"),

  obtenerPorId: (id) => apiRequest(`/productos/${id}`),

  // API externa (mindicador.cl a través del microservicio de productos): dólar, euro y UF en CLP
  divisas: () => apiRequest("/productos/divisas"),

  crear: (producto) =>
    apiRequest("/productos", {
      method: "POST",
      body: JSON.stringify(producto),
    }),

  actualizar: (id, producto) =>
    apiRequest(`/productos/${id}`, {
      method: "PATCH",
      body: JSON.stringify(producto),
    }),

  eliminar: (id) =>
    apiRequest(`/productos/${id}`, {
      method: "DELETE",
    }),

  restablecer: () =>
    apiRequest("/productos/restablecer", {
      method: "POST",
    }),
};

// COMPRAS Y ENCARGOS
export const compraService = {
  crearPedido: (pedido) =>
    apiRequest("/compras", {
      method: "POST",
      body: JSON.stringify(pedido),
    }),

  // Todos los pedidos (solo admin)
  obtenerPedidos: async () => lista(await apiRequest("/compras"), "pedidoList", "pedidos"),

  // Pedidos de un usuario (el cliente solo puede pedir los suyos)
  obtenerPedidosDe: async (email) =>
    lista(await apiRequest(`/compras/usuario/${encodeURIComponent(email)}`), "pedidoList", "pedidos"),

  actualizarPedido: (id, campos) =>
    apiRequest(`/compras/${id}`, {
      method: "PATCH",
      body: JSON.stringify(campos),
    }),

  eliminarPedido: (id) =>
    apiRequest(`/compras/${id}`, {
      method: "DELETE",
    }),

  crearEncargo: (encargo) =>
    apiRequest("/compras/encargos", {
      method: "POST",
      body: JSON.stringify(encargo),
    }),

  // Todos los encargos (solo admin)
  obtenerEncargos: async () => lista(await apiRequest("/compras/encargos"), "encargoList", "encargos"),

  // Encargos de un usuario (el cliente solo puede pedir los suyos)
  obtenerEncargosDe: async (email) =>
    lista(await apiRequest(`/compras/encargos/usuario/${encodeURIComponent(email)}`), "encargoList", "encargos"),

  actualizarEncargo: (id, campos) =>
    apiRequest(`/compras/encargos/${id}`, {
      method: "PATCH",
      body: JSON.stringify(campos),
    }),

  eliminarEncargo: (id) =>
    apiRequest(`/compras/encargos/${id}`, {
      method: "DELETE",
    }),
};

// CONTENIDO: BLOGS Y CONTACTO
export const contenidoService = {
  obtenerBlogs: async () => lista(await apiRequest("/contenido/blogs"), "blogList", "blogs"),

  crearBlog: (blog) =>
    apiRequest("/contenido/blogs", {
      method: "POST",
      body: JSON.stringify(blog),
    }),

  actualizarBlog: (id, blog) =>
    apiRequest(`/contenido/blogs/${id}`, {
      method: "PUT",
      body: JSON.stringify(blog),
    }),

  eliminarBlog: (id) =>
    apiRequest(`/contenido/blogs/${id}`, {
      method: "DELETE",
    }),

  enviarContacto: (mensaje) =>
    apiRequest("/contenido/contacto", {
      method: "POST",
      body: JSON.stringify(mensaje),
    }),
};
