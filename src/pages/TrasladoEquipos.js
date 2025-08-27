// Reemplaza el contenido de tu archivo 'src/pages/TrasladoEquipos.js' con este código.

import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_CAJAS_URL = 'http://127.0.0.1:8000/api/cajas/';
const API_ALMACENES_URL = 'http://127.0.0.1:8000/api/almacenes/';
const API_MODELOS_URL = 'http://127.0.0.1:8000/api/modelos/';
const API_TRASLADAR_URL = 'http://127.0.0.1:8000/api/trasladar/';

function TrasladoEquipos() {
    // Estados de datos
    const [cajasDisponibles, setCajasDisponibles] = useState([]);
    const [almacenes, setAlmacenes] = useState([]);
    const [modelos, setModelos] = useState([]);
    
    // Estados de UI
    const [listaTraslado, setListaTraslado] = useState({});
    const [almacenDestinoId, setAlmacenDestinoId] = useState('');
    const [searchTerm, setSearchTerm] = useState('');
    const [modeloFiltro, setModeloFiltro] = useState('');
    const [cajaActiva, setCajaActiva] = useState(null);
    const [equiposEnCajaActiva, setEquiposEnCajaActiva] = useState([]);
    
    // Estados de feedback
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [isModalLoading, setIsModalLoading] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    const fetchData = async () => {
        setIsLoading(true);
        try {
            const [cajasRes, almacenesRes, modelosRes] = await Promise.all([
                axios.get(API_CAJAS_URL),
                axios.get(API_ALMACENES_URL),
                axios.get(API_MODELOS_URL)
            ]);
            setCajasDisponibles(cajasRes.data);
            setAlmacenes(almacenesRes.data);
            setModelos(modelosRes.data);
        } catch (err) {
            setError('Error al cargar datos iniciales. Asegúrate de que el backend esté funcionando correctamente.');
        }
        setIsLoading(false);
    };

    const handleAddCaja = (caja) => {
        const cajaId = caja.id;
        if (!listaTraslado[cajaId]) {
            setListaTraslado({
                ...listaTraslado,
                [cajaId]: { ...caja, serialesSeleccionados: [] }
            });
        }
        setSearchTerm('');
    };

    const handleRemoveCaja = (cajaId) => {
        const nuevaLista = { ...listaTraslado };
        delete nuevaLista[cajaId];
        setListaTraslado(nuevaLista);
    };

    const openEquipoSelector = async (caja) => {
        setCajaActiva(caja);
        setIsModalLoading(true);
        try {
            const response = await axios.get(`${API_CAJAS_URL}${caja.id}/equipos_disponibles/`);
            setEquiposEnCajaActiva(response.data);
        } catch (err) {
            setError(`Error al cargar equipos para la caja ${caja.codigo}.`);
        }
        setIsModalLoading(false);
    };

    const handleEquipoSelection = (serial) => {
        const cajaId = cajaActiva.id;
        const currentSelection = listaTraslado[cajaId]?.serialesSeleccionados || [];
        const newSelection = currentSelection.includes(serial)
            ? currentSelection.filter(s => s !== serial)
            : [...currentSelection, serial];
        
        setListaTraslado({
            ...listaTraslado,
            [cajaId]: { ...listaTraslado[cajaId], serialesSeleccionados: newSelection }
        });
    };

    // --- NUEVO: Lógica para seleccionar/deseleccionar todos ---
    const handleSelectAllEquipos = () => {
        const cajaId = cajaActiva.id;
        const allSerials = equiposEnCajaActiva.map(eq => eq.serial);
        const currentSelection = listaTraslado[cajaId]?.serialesSeleccionados || [];

        // Si ya están todos seleccionados, deseleccionamos todos. Si no, los seleccionamos.
        const newSelection = currentSelection.length === allSerials.length ? [] : allSerials;

        setListaTraslado({
            ...listaTraslado,
            [cajaId]: { ...listaTraslado[cajaId], serialesSeleccionados: newSelection }
        });
    };

    const handleTrasladoSubmit = async (e) => {
        e.preventDefault();
        if (Object.keys(listaTraslado).length === 0 || !almacenDestinoId) {
            setError('Debes añadir al menos una caja y seleccionar un destino.');
            return;
        }
        
        setIsLoading(true);
        setError('');
        setSuccess('');

        const payload = {
            almacen_destino_id: almacenDestinoId,
            traslados: Object.values(listaTraslado)
                .filter(item => item.serialesSeleccionados.length > 0)
                .map(item => ({
                    caja_id: item.id,
                    seriales: item.serialesSeleccionados
                }))
        };
        
        if (payload.traslados.length === 0) {
            setError("Debes seleccionar al menos un equipo para trasladar.");
            setIsLoading(false);
            return;
        }

        try {
            const response = await axios.post(API_TRASLADAR_URL, payload);
            setSuccess(response.data.detail);
            setListaTraslado({});
            setAlmacenDestinoId('');
            fetchData();
        } catch (err) {
            const errorMessage = err.response?.data ? JSON.stringify(err.response.data) : err.message;
            setError(`Error al realizar el traslado: ${errorMessage}`);
        }
        setIsLoading(false);
    };

    const cajasFiltradas = cajasDisponibles
        .filter(caja => {
            const coincideModelo = modeloFiltro ? caja.modelo_nombre === modeloFiltro : true;
            const coincideBusqueda = searchTerm ? caja.codigo.toLowerCase().includes(searchTerm.toLowerCase()) : true;
            return coincideModelo && coincideBusqueda;
        })
        .sort((a, b) => {
            const codigoA = parseInt(a.codigo, 10);
            const codigoB = parseInt(b.codigo, 10);
            return codigoA - codigoB;
        });

    return (
        <div style={{ padding: '2rem', maxWidth: '1200px', margin: 'auto' }}>
            {/* --- MODAL MEJORADO --- */}
            {cajaActiva && (
                <div 
                    style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 100 }}
                    // --- AÑADIDO: Cierra el modal al hacer clic en el fondo ---
                    onClick={(e) => { if (e.target === e.currentTarget) setCajaActiva(null); }}
                >
                    <div style={{ background: 'white', padding: '2rem', borderRadius: '5px', width: '500px', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }}>
                        <h3>Seleccionar Equipos de Caja {cajaActiva.codigo} ({cajaActiva.modelo_nombre})</h3>
                        
                        {/* --- AÑADIDO: Botón para seleccionar todos --- */}
                        <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <button type="button" onClick={handleSelectAllEquipos} style={{ padding: '8px 12px' }}>
                                Seleccionar / Deseleccionar Todos
                            </button>
                            <strong>
                                Seleccionados: {(listaTraslado[cajaActiva.id]?.serialesSeleccionados || []).length} / {equiposEnCajaActiva.length}
                            </strong>
                        </div>

                        <div style={{ flexGrow: 1, overflowY: 'auto', border: '1px solid #ccc', padding: '10px' }}>
                            {isModalLoading ? <p>Cargando equipos...</p> : equiposEnCajaActiva.map(equipo => (
                                <div key={equipo.serial} style={{ padding: '10px', display: 'flex', alignItems: 'center', borderBottom: '1px solid #eee' }}>
                                    <input
                                        type="checkbox"
                                        id={`checkbox-${equipo.serial}`}
                                        checked={(listaTraslado[cajaActiva.id]?.serialesSeleccionados || []).includes(equipo.serial)}
                                        onChange={() => handleEquipoSelection(equipo.serial)}
                                        style={{ marginRight: '10px', width: '18px', height: '18px' }}
                                    />
                                    <label htmlFor={`checkbox-${equipo.serial}`}>{equipo.serial}</label>
                                </div>
                            ))}
                        </div>
                        <button onClick={() => setCajaActiva(null)} style={{ marginTop: '1rem', padding: '10px 20px', background: '#007bff', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}>Confirmar Selección</button>
                    </div>
                </div>
            )}

            <h1 style={{ borderBottom: '2px solid #eee', paddingBottom: '1rem', marginBottom: '2rem' }}>Traslado de Equipos por Caja</h1>
            
            {error && <div style={{ color: 'red', background: '#ffe6e6', padding: '1rem', marginBottom: '1rem', borderRadius: '5px' }}>{error}</div>}
            {success && <div style={{ color: 'green', background: '#e6ffe6', padding: '1rem', marginBottom: '1rem', borderRadius: '5px' }}>{success}</div>}

            <form onSubmit={handleTrasladoSubmit}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                    <div>
                        <h3>1. Buscar y Añadir Cajas</h3>
                        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                            <select value={modeloFiltro} onChange={(e) => setModeloFiltro(e.target.value)} style={{ padding: '0.75rem', flexBasis: '40%' }}>
                                <option value="">Todos los modelos</option>
                                {modelos.map(modelo => <option key={modelo.id} value={modelo.nombre}>{modelo.nombre}</option>)}
                            </select>
                            <input type="text" placeholder="Escribe el código de la caja..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ padding: '0.75rem', flexGrow: 1 }}/>
                        </div>
                        <div style={{ height: '150px', overflowY: 'auto', border: '1px solid #ccc', borderRadius: '5px' }}>
                            {cajasFiltradas.map(caja => (
                                <div key={caja.id} onClick={() => handleAddCaja(caja)} style={{ padding: '0.75rem', cursor: 'pointer', borderBottom: '1px solid #eee', display: 'flex', justifyContent: 'space-between' }}>
                                    <span>{caja.codigo} <small>({caja.modelo_nombre})</small></span>
                                    <small>Disponibles: {caja.equipos_disponibles}</small>
                                </div>
                            ))}
                        </div>
                        
                        <h4 style={{ marginTop: '2rem' }}>Cajas a Trasladar ({Object.keys(listaTraslado).length})</h4>
                        <div style={{ height: '250px', overflowY: 'auto', border: '1px solid #ccc', padding: '1rem', borderRadius: '5px', background: '#f9f9f9' }}>
                            {Object.keys(listaTraslado).length === 0 ? <p>Añade cajas usando el buscador.</p> : Object.values(listaTraslado).map(item => (
                                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem 0', borderBottom: '1px solid #eee' }}>
                                    <div>
                                        <strong>{item.codigo}</strong> <small>({item.modelo_nombre})</small><br/>
                                        <small>Seleccionados: {item.serialesSeleccionados.length} / {item.equipos_disponibles}</small>
                                    </div>
                                    <div>
                                        <button type="button" onClick={() => openEquipoSelector(item)} style={{ padding: '5px 10px', marginRight: '10px', cursor: 'pointer' }}>Seleccionar Equipos</button>
                                        <button type="button" onClick={() => handleRemoveCaja(item.id)} style={{ background: 'red', color: 'white', border: 'none', borderRadius: '50%', width: '24px', height: '24px', cursor: 'pointer' }}>X</button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                    <div>
                        <h3>2. Seleccionar Destino</h3>
                        <select value={almacenDestinoId} onChange={(e) => setAlmacenDestinoId(e.target.value)} required style={{ width: '100%', padding: '0.75rem', fontSize: '1rem' }}>
                            <option value="" disabled>Selecciona un almacén...</option>
                            {almacenes.map(almacen => <option key={almacen.id} value={almacen.id}>{almacen.nombre}</option>)}
                        </select>
                        <button type="submit" disabled={isLoading} style={{ width: '100%', padding: '1rem', fontSize: '1.2rem', background: '#007bff', color: 'white', border: 'none', borderRadius: '5px', marginTop: '2rem', cursor: 'pointer', opacity: isLoading ? 0.7 : 1 }}>
                            {isLoading ? 'Procesando...' : `Confirmar Traslado`}
                        </button>
                    </div>
                </div>
            </form>
        </div>
    );
}

export default TrasladoEquipos;
