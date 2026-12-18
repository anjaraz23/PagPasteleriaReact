# Creamy · Frontend

Tienda online de una pastelería artesanal: catálogo, carrito, compra, encargos de tortas personalizadas, blog y panel de administración.

Este repo es el **frontend** (React). El backend está en [BackendCreamy](https://github.com/DiegoRebaza/BackendCreamy).

## Tecnologías

React 19 · Vite · React Router · Bootstrap 5 / React-Bootstrap · GSAP (animaciones) · TipTap (editor de texto) · Vitest

## Funcionalidades

- **Catálogo** con filtros, stock, descuentos y precios de referencia en USD, EUR y UF (API externa [mindicador.cl](https://mindicador.cl), vía backend).
- **Carrito** lateral guardado en el navegador, limitado por el stock.
- **Compra** con retiro en tienda o despacho (solo Región Metropolitana) y pago simulado.
- **Mis compras**: historial y estado de los pedidos.
- **Encargos** de tortas: pisos, sabor, ingredientes removibles, fecha y diseño con editor de texto y foto.
- **Registro e inicio de sesión** con JWT.
- **Panel de administración** (`/admin`): productos, usuarios y pedidos.

## Cómo ejecutarlo

Requisitos: Node.js 20.19 o superior y el [backend](https://github.com/DiegoRebaza/BackendCreamy) corriendo.

```bash
npm install
npm run dev          # http://localhost:5173
```

Por defecto el front llama al gateway en `http://localhost:8080`. Para usar otro backend, crea un archivo `.env.development.local`:

```
VITE_API_URL=http://otra-direccion:8080
```

## Scripts

| Comando | Qué hace |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Compila a `dist/` |
| `npm test` | Ejecuta las pruebas una vez |
| `npm run test:watch` | Pruebas en modo observador |
| `npm run lint` | Revisa el código con ESLint |

## Estructura

```
src/
├── pages/        Vistas (Inicio, Productos, Checkout, Reservas, Admin, ...)
├── components/   Componentes reutilizables (admin/ = panel de administración)
├── context/      Estado global: sesión, carrito, productos, mensajes
├── services/     Llamadas a la API (api.js, creamyServices.js)
├── utils/        Validaciones, pago, divisas
├── data/         Datos fijos (comunas de la RM, opciones de encargos)
├── css/          Un archivo de estilos por vista
└── tests/        Pruebas con Vitest
```

## Despliegue

El `Dockerfile` compila el sitio y lo sirve con Nginx, que además reenvía `/api/*` al gateway. Se despliega junto al backend con Docker Compose: ver [DESPLIEGUE-AWS.md](https://github.com/DiegoRebaza/BackendCreamy/blob/main/DESPLIEGUE-AWS.md) en el repo del backend.

## Equipo

Diego Rebaza · Antonia Jara

Tablero del proyecto: [Trello](https://trello.com/invite/b/6ac7c2787ce45af8d5a2b3f7/ATTI6a3d72b3ca3f22e3d14a9ed23487fdc7913735B4/pag-real-creamy-pasteleria)
