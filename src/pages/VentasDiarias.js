import React, { useState, useEffect } from 'react';
import axios from 'axios';

const API_EQUIPOS_URL = 'http://127.0.0.1:8000/api/equipos/';
const API_VENTAS_URL = 'http://127.0.0.1:8000/api/ventas/';
const API_ALMACENES_URL = 'http://127.0.0.1:8000/api/almacenes/';
const API_MODELOS_URL = 'http://127.0.0.1:8000/api/modelos/';
// Ya no necesitamos la URL de previsualización
// const API_PREVIEW_URL = 'http://127.0.0.1:8000/api/ventas/previsualizar-nota/';

function VentasDiarias() {
    // Estados para los datos de los selectores
    const [almacenes, setAlmacenes] = useState([]);
    const [modelos, setModelos] = useState([]);
    
    // Estados para los datos de la tabla
    const [equiposDisponibles, setEquiposDisponibles] = useState([]);
    const [historialVentas, setHistorialVentas] = useState([]);
    
    // Estados para los filtros
    const [almacenFiltro, setAlmacenFiltro] = useState('');
    const [modeloFiltro, setModeloFiltro] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    // Estados para el formulario de venta
    const [serialesParaVender, setSerialesParaVender] = useState([]);
    const [observaciones, setObservaciones] = useState('');

    // Estados de feedback
    const [error, setError] = useState('');
    const [success, setSuccess] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    // Ya no necesitamos el estado de previsualización
    // const [isPreviewing, setIsPreviewing] = useState(false);

    // Carga los datos iniciales (filtros e historial) una sola vez
    useEffect(() => {
        const fetchInitialData = async () => {
            try {
                const [almacenesRes, modelosRes, ventasRes] = await Promise.all([
                    axios.get(API_ALMACENES_URL),
                    axios.get(API_MODELOS_URL),
                    axios.get(API_VENTAS_URL),
                ]);
                setAlmacenes(almacenesRes.data);
                setModelos(modelosRes.data);
                setHistorialVentas(ventasRes.data);
            } catch (err) {
                setError('Error al cargar datos iniciales.');
            }
        };
        fetchInitialData();
    }, []);

    // Este efecto se ejecuta cada vez que cambia un filtro
    useEffect(() => {
        const fetchEquipos = async () => {
            if (!almacenFiltro) {
                setEquiposDisponibles([]);
                return;
            }
            
            setIsLoading(true);
            try {
                const params = new URLSearchParams();
                params.append('ubicacion_id', almacenFiltro);
                if (modeloFiltro) {
                    params.append('modelo_id', modeloFiltro);
                }
                
                const response = await axios.get(`${API_EQUIPOS_URL}?${params.toString()}`);
                const equiposFiltrados = response.data.filter(eq => eq.status === 'DISPONIBLE');
                setEquiposDisponibles(equiposFiltrados);

            } catch (err) {
                setError('Error al cargar los equipos.');
            }
            setIsLoading(false);
        };

        fetchEquipos();
    }, [almacenFiltro, modeloFiltro]);

    const handleAddSerial = (serial) => {
        if (serial && !serialesParaVender.includes(serial)) {
            setSerialesParaVender([...serialesParaVender, serial]);
        }
    };

    const handleRemoveSerial = (serialToRemove) => {
        setSerialesParaVender(serialesParaVender.filter(s => s !== serialToRemove));
    };

    const handleVentaSubmit = async (e) => {
        e.preventDefault();
        if (serialesParaVender.length === 0) {
            setError('Debes añadir al menos un equipo para registrar la venta.');
            return;
        }
        setIsLoading(true);
        setError('');
        setSuccess('');
        const payload = { seriales: serialesParaVender, observaciones: observaciones };
        try {
            const response = await axios.post(API_VENTAS_URL, payload);
            setSuccess(response.data.detail);
            const ventaId = response.data.venta_id;
            if (ventaId) {
                window.open(`${API_VENTAS_URL}${ventaId}/nota_entrega/`, '_blank');
            }
            setSerialesParaVender([]);
            setObservaciones('');
            
            const [equiposRes, ventasRes] = await Promise.all([
                axios.get(`${API_EQUIPOS_URL}?ubicacion_id=${almacenFiltro}&modelo_id=${modeloFiltro}`),
                axios.get(API_VENTAS_URL)
            ]);
            setEquiposDisponibles(equiposRes.data.filter(eq => eq.status === 'DISPONIBLE'));
            setHistorialVentas(ventasRes.data);

        } catch (err) {
            const errorMessage = err.response?.data ? JSON.stringify(err.response.data) : err.message;
            setError(`Error al registrar la venta: ${errorMessage}`);
        }
        setIsLoading(false);
    };

    // --- FUNCIÓN ELIMINADA ---
    // const handlePreview = async () => { ... };

    const equiposFiltradosBusqueda = searchTerm
        ? equiposDisponibles.filter(eq => eq.serial.toLowerCase().includes(searchTerm.toLowerCase()))
        : equiposDisponibles;

    return (
        <div style={{ padding: '2rem', maxWidth: '1400px', margin: 'auto' }}>
            <h1 style={{ borderBottom: '2px solid #eee', paddingBottom: '1rem', marginBottom: '2rem' }}>Registro de Ventas Diarias</h1>
            
            {error && <div style={{ color: 'red', background: '#ffe6e6', padding: '1rem', marginBottom: '1rem', borderRadius: '5px' }}>{error}</div>}
            {success && <div style={{ color: 'green', background: '#e6ffe6', padding: '1rem', marginBottom: '1rem', borderRadius: '5px' }}>{success}</div>}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '2rem' }}>
                <div>
                    <h2>Equipos Disponibles ({equiposFiltradosBusqueda.length})</h2>
                    <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
                        <select id="almacen-select" value={almacenFiltro} onChange={(e) => setAlmacenFiltro(e.target.value)} style={{ padding: '0.75rem', flex: 1 }}>
                            <option value="">Selecciona un Almacén...</option>
                            {almacenes.map(almacen => <option key={almacen.id} value={almacen.id}>{almacen.nombre}</option>)}
                        </select>
                        <select value={modeloFiltro} onChange={(e) => setModeloFiltro(e.target.value)} style={{ padding: '0.75rem', flex: 1 }} disabled={!almacenFiltro}>
                            <option value="">Todos los Modelos</option>
                            {modelos.map(modelo => <option key={modelo.id} value={modelo.id}>{modelo.nombre}</option>)}
                        </select>
                    </div>
                    <input 
                        type="text" 
                        placeholder="Buscar serial en la lista..." 
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        style={{ width: '100%', padding: '0.75rem', boxSizing: 'border-box', marginBottom: '1rem' }}
                        disabled={!almacenFiltro}
                    />
                    <div style={{ height: '450px', overflowY: 'auto', border: '1px solid #ccc', borderRadius: '5px' }}>
                        {!almacenFiltro ? <p style={{textAlign: 'center', padding: '2rem'}}>Selecciona un almacén para ver los equipos.</p> :
                         isLoading ? <p style={{textAlign: 'center', padding: '2rem'}}>Cargando...</p> :
                         equiposFiltradosBusqueda.map(eq => (
                            <div key={eq.serial} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem', borderBottom: '1px solid #eee' }}>
                                <span>{eq.serial}</span>
                                <button onClick={() => handleAddSerial(eq.serial)} disabled={serialesParaVender.includes(eq.serial)} style={{ padding: '0.25rem 0.5rem', cursor: 'pointer' }}>Añadir</button>
                            </div>
                        ))}
                    </div>
                </div>

                <div>
                    <h2>Nueva Venta</h2>
                    <form onSubmit={handleVentaSubmit}>
                        <label>Equipos en esta Venta ({serialesParaVender.length})</label>
                        <div style={{ height: '200px', overflowY: 'auto', border: '1px solid #ccc', padding: '1rem', borderRadius: '5px', background: '#f9f9f9', marginBottom: '1rem' }}>
                            {serialesParaVender.length > 0 ? serialesParaVender.map(serial => (
                                <div key={serial} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem', borderBottom: '1px solid #eee' }}>
                                    <span>{serial}</span>
                                    <button type="button" onClick={() => handleRemoveSerial(serial)} style={{ background: 'red', color: 'white', border: 'none', borderRadius: '50%', width: '24px', height: '24px', cursor: 'pointer' }}>X</button>
                                </div>
                            )) : <p>Añade equipos desde la lista de disponibles.</p>}
                        </div>
                        <div style={{ marginBottom: '1rem' }}>
                            <label>Observaciones (Opcional)</label>
                            <textarea value={observaciones} onChange={(e) => setObservaciones(e.target.value)} style={{ width: '100%', padding: '0.75rem', boxSizing: 'border-box', minHeight: '80px' }} />
                        </div>
                        {/* --- BOTÓN ÚNICO ACTUALIZADO --- */}
                        <button 
                            type="submit" 
                            disabled={isLoading || serialesParaVender.length === 0}
                            style={{ width: '100%', padding: '1rem', fontSize: '1.2rem', background: '#28a745', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
                        >
                            {isLoading ? 'Registrando...' : `Registrar Venta y Generar PDF`}
                        </button>
                    </form>
                </div>
                <div>
                    <h2>Historial de Ventas</h2>
                    <div style={{ height: '525px', overflowY: 'auto', border: '1px solid #ccc', borderRadius: '5px' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                            <thead style={{ position: 'sticky', top: 0, background: '#f8f9fa' }}>
                                <tr>
                                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Fecha</th>
                                    <th style={{ padding: '0.75rem', textAlign: 'left' }}>Equipos</th>
                                </tr>
                            </thead>
                            <tbody>
                                {historialVentas.map(venta => (
                                    <tr key={venta.id} style={{ borderBottom: '1px solid #eee' }}>
                                        <td style={{ padding: '0.75rem', whiteSpace: 'nowrap' }}>{new Date(venta.fecha_venta).toLocaleDateString()}</td>
                                        <td style={{ padding: '0.75rem' }}>{venta.items.length}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default VentasDiarias;