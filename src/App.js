// Reemplaza el contenido de tu archivo 'src/App.js' con este código.

import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import './App.css';

// Importamos los componentes y páginas
import Navbar from './components/Navbar';
import Dashboard from './components/Dashboard';
import TrasladoEquipos from './pages/TrasladoEquipos'; // La nueva página
import VentasDiarias from './pages/VentasDiarias'; // La nueva página

function App() {
  return (
    <Router>
      <div className="App">
        <Navbar />
        <main>
          <Routes>
            {/* Ruta para el Dashboard (página principal) */}
            <Route path="/" element={<Dashboard />} />
            {/* Ruta para la nueva página de traslados */}
            <Route path="/traslados" element={<TrasladoEquipos />} />
            {/* --- NUEVA RUTA PARA VENTAS DIARIAS --- */}
            <Route path="/ventas" element={<VentasDiarias />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
