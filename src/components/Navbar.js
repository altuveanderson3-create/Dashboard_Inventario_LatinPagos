// Actualiza tu archivo 'src/components/Navbar.js' con este código.

import React from 'react';
import { Link } from 'react-router-dom';

function Navbar() {
    const navStyle = {
        background: '#333',
        color: '#fff',
        padding: '1rem',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    };

    const linkContainerStyle = {
        display: 'flex',
        gap: '1rem'
    };

    const linkStyle = {
        color: 'white',
        textDecoration: 'none',
        padding: '0.5rem 1rem',
        borderRadius: '5px',
        transition: 'background 0.3s'
    };
    
    return (
        <nav style={navStyle}>
            <div>
                <Link to="/" style={{...linkStyle, fontSize: '1.5rem', fontWeight: 'bold'}}>CONTROL DE INVENTARIO LATIN PAGOS</Link>
            </div>
            <div style={linkContainerStyle}>
                <Link to="/" style={linkStyle}>Dashboard</Link>
                <Link to="/traslados" style={linkStyle}>Trasladar Equipos</Link>
                {/* --- NUEVO ENLACE --- */}
                <Link to="/ventas" style={linkStyle}>Ventas Diarias</Link>
            </div>
        </nav>
    );
}

export default Navbar;
