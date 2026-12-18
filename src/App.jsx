import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Inicio from './pages/Inicio.jsx'
import Productos from './pages/Productos.jsx'
import Reservas from './pages/Reservas.jsx'
import Contacto from './pages/Contacto.jsx'
import Login from './pages/Login.jsx'
import Registro from './pages/Registro.jsx'
import Admin from './pages/Admin.jsx'
import MisCompras from './pages/MisCompras.jsx'
import Blog from './pages/Blog.jsx'
import Checkout from './pages/Checkout.jsx'


export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Inicio />} />
        <Route path="/productos" element={<Productos />} />
        <Route path="/reservas" element={<Reservas />} />
        <Route path="/contacto" element={<Contacto />} />
        <Route path="/login" element={<Login />} />
        <Route path="/registro" element={<Registro />} />
        <Route path="/mis-compras" element={<MisCompras/>} />
        <Route path="/blog" element={<Blog />} />
        <Route path="/checkout" element={<Checkout />} />
      </Route>
      {/* El panel de admin tiene su propio layout (barra lateral), sin header ni footer */}
      <Route path="/admin" element={<Admin />} />
    </Routes>
  )
}
