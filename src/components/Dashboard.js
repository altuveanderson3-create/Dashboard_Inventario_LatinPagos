// Reemplaza el contenido de tu archivo 'src/components/Dashboard.js' con este código.

import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import axios from 'axios';
import L from 'leaflet';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

// --- Componentes y URLs ---
const createColoredIcon = (color) => {
    const markerHtml = `<div style="background-color: ${color}; width: 2rem; height: 2rem; display: block; left: -1rem; top: -1.5rem; position: relative; border-radius: 2rem 2rem 0; transform: rotate(45deg); border: 1px solid #FFFFFF; box-shadow: 0 0 2px #000;"></div>`;
    return L.divIcon({ html: markerHtml, className: "my-custom-pin", iconAnchor: [0, 24], popupAnchor: [0, -36] });
};
const greenIcon = createColoredIcon('#28a745');
const yellowIcon = createColoredIcon('#ffc107');
const redIcon = createColoredIcon('#dc3545');

const API_ALMACENES_URL = 'http://127.0.0.1:8000/api/almacenes/';
const API_STATS_URL = 'http://127.0.0.1:8000/api/dashboard-stats/';
const VENEZUELA_CENTER = [8.42, -66.58];

function MapController({ almacenes }) {
    const map = useMap();
    useEffect(() => {
        if (almacenes.length > 0) {
            const markersWithCoords = almacenes.filter(a => a.latitude && a.longitude);
            if (markersWithCoords.length > 0) {
                const bounds = L.latLngBounds(markersWithCoords.map(a => [a.latitude, a.longitude]));
                map.fitBounds(bounds, { padding: [50, 50] });
            }
        }
    }, [almacenes, map]);
    return null;
}

const MapLegend = () => {
    const legendStyle = {
        position: 'absolute',
        bottom: '20px',
        right: '20px',
        backgroundColor: 'white',
        padding: '10px 15px',
        borderRadius: '5px',
        zIndex: 1000,
        boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
        fontSize: '14px',
    };
    const itemStyle = { display: 'flex', alignItems: 'center', marginBottom: '5px' };
    const colorBoxStyle = (color) => ({ width: '18px', height: '18px', backgroundColor: color, marginRight: '8px', border: '1px solid #ccc', borderRadius: '3px' });

    return (
        <div style={legendStyle}>
            <h4 style={{ margin: '0 0 10px 0' }}>Leyenda de Stock</h4>
            <div style={itemStyle}><span style={colorBoxStyle('#28a745')}></span> Más de 3 equipos</div>
            <div style={itemStyle}><span style={colorBoxStyle('#ffc107')}></span> 1 a 3 equipos</div>
            <div style={itemStyle}><span style={colorBoxStyle('#dc3545')}></span> Sin equipos</div>
        </div>
    );
};

function Dashboard() {
    const [almacenes, setAlmacenes] = useState([]);
    const [stats, setStats] = useState(null);
    const [error, setError] = useState(null);
    const [filtroAlmacen, setFiltroAlmacen] = useState('global');

    useEffect(() => {
        const fetchData = async () => {
            try {
                const almacenesRes = await axios.get(API_ALMACENES_URL);
                setAlmacenes(almacenesRes.data);
            } catch (error) {
                setError("No se pudieron cargar los almacenes.");
            }
        };
        fetchData();
    }, []);

    useEffect(() => {
        const fetchStats = async () => {
            setStats(null); // Muestra 'Cargando...' mientras se actualizan los datos
            try {
                let statsUrl = API_STATS_URL;
                if (filtroAlmacen !== 'global') {
                    statsUrl = `${API_STATS_URL}?almacen_id=${filtroAlmacen}`;
                }
                const statsRes = await axios.get(statsUrl);
                setStats(statsRes.data);
            } catch (error) {
                setError("No se pudieron cargar las estadísticas.");
            }
        };
        fetchStats();
    }, [filtroAlmacen]);

    const getTotalEquipos = (counts) => {
        if (!counts) return 0;
        return Object.values(counts).reduce((sum, count) => sum + count, 0);
    };

    const getMarkerIcon = (almacen) => {
        const total = getTotalEquipos(almacen.equipos_count_by_model);
        if (total === 0) return redIcon;
        if (total <= 3) return yellowIcon;
        return greenIcon;
    };

    if (error) return <div style={{ padding: '20px', color: 'red' }}>Error: {error}</div>;
    
    // --- DATOS PARA LAS GRÁFICAS ---
    const COLORS = { 'DISPONIBLE': '#28a745', 'DESPACHADO': '#ffc107', 'VENDIDO': '#007bff' };
    const pieChartData = stats?.equipos_por_estado.map(item => ({ name: item.status, value: item.count })) || [];
    const topDespachosData = stats?.top_almacenes_despachos.map(item => ({ name: item.almacen_destino__nombre, Movimientos: item.count })) || [];
    const stockPorModeloData = stats?.modelos_en_stock.map(item => ({ name: item.modelo__nombre, Cantidad: item.count })) || [];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', padding: '1rem', height: 'calc(100vh - 80px)', gap: '1rem' }}>
            <div style={{ flexShrink: 0, background: '#f8f9fa', padding: '1rem', borderRadius: '8px', border: '1px solid #ccc' }}>
                <label htmlFor="filtro-almacen" style={{ marginRight: '1rem', fontWeight: 'bold' }}>Ver Estadísticas Por:</label>
                <select 
                    id="filtro-almacen"
                    value={filtroAlmacen}
                    onChange={(e) => setFiltroAlmacen(e.target.value)}
                    style={{ padding: '0.5rem', borderRadius: '5px', minWidth: '300px' }}
                >
                    <option value="global">Nivel Nacional (Global)</option>
                    {almacenes.map(almacen => (
                        <option key={almacen.id} value={almacen.id}>{almacen.nombre}</option>
                    ))}
                </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gridTemplateRows: '1fr 1fr', gap: '1rem', flexGrow: 1 }}>
                <div style={{ gridRow: '1 / 3', position: 'relative', border: '1px solid #ccc', borderRadius: '8px', overflow: 'hidden' }}>
                    <MapContainer center={VENEZUELA_CENTER} zoom={6} style={{ height: '100%', width: '100%' }}>
                        <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap contributors' />
                        {almacenes.map(almacen => (
                            almacen.latitude && almacen.longitude && (
                                <Marker key={almacen.id} position={[almacen.latitude, almacen.longitude]} icon={getMarkerIcon(almacen)}>
                                    <Popup><b>{almacen.nombre}</b><br />Total Equipos: <strong>{getTotalEquipos(almacen.equipos_count_by_model)}</strong></Popup>
                                </Marker>
                            )
                        ))}
                        <MapController almacenes={almacenes} />
                    </MapContainer>
                    <MapLegend />
                </div>

                <div style={{ border: '1px solid #ccc', borderRadius: '8px', padding: '1rem' }}>
                    <h3 style={{marginTop: 0}}>Equipos por Estado</h3>
                    {!stats ? <p>Cargando...</p> : pieChartData.length > 0 ? (
                        <ResponsiveContainer width="100%" height="90%">
                            <PieChart>
                                <Pie data={pieChartData} dataKey="value" nameKey="name" cx="50%" cy="45%" outerRadius={80} label>
                                    {pieChartData.map((entry, index) => <Cell key={`cell-${index}`} fill={COLORS[entry.name] || '#8884d8'} />)}
                                </Pie>
                                <Tooltip />
                                <Legend wrapperStyle={{top: '85%'}}/>
                            </PieChart>
                        </ResponsiveContainer>
                    ) : <p>No hay datos para mostrar.</p>}
                </div>
                
                <div style={{ border: '1px solid #ccc', borderRadius: '8px', padding: '1rem' }}>
                    {filtroAlmacen === 'global' ? (
                        <>
                            {/* --- CORREGIDO: Se muestra una gráfica más útil --- */}
                            <h3 style={{marginTop: 0}}>Top 5 Almacenes por Movimiento</h3>
                            {!stats ? <p>Cargando...</p> : topDespachosData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="90%">
                                    <BarChart data={topDespachosData} layout="vertical" margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis type="number" />
                                        <YAxis type="category" dataKey="name" width={120} />
                                        <Tooltip />
                                        <Bar dataKey="Movimientos" fill="#82ca9d" />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : <p>No hay datos de movimientos para mostrar.</p>}
                        </>
                    ) : (
                        <>
                            <h3 style={{marginTop: 0}}>Desglose de Modelos en Stock</h3>
                            {!stats ? <p>Cargando...</p> : stockPorModeloData.length > 0 ? (
                                <ResponsiveContainer width="100%" height="90%">
                                    <BarChart data={stockPorModeloData}>
                                        <CartesianGrid strokeDasharray="3 3" />
                                        <XAxis dataKey="name" />
                                        <YAxis allowDecimals={false} />
                                        <Tooltip />
                                        <Legend />
                                        <Bar dataKey="Cantidad" fill="#8884d8" />
                                    </BarChart>
                                </ResponsiveContainer>
                            ) : <p>No hay equipos en este almacén.</p>}
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Dashboard;
