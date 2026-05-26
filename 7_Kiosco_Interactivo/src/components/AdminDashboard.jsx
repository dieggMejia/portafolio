import React, { useEffect, useState } from 'react';
import { db } from '../services/database';
import { useNavigate } from 'react-router-dom';
import { Layout, LogOut, CheckCircle, XCircle, Users, BarChart2, MessageSquare } from 'lucide-react';

export default function AdminDashboard() {
    const [user, setUser] = useState(null);
    const [rooms, setRooms] = useState([]);
    const [stats, setStats] = useState([]);
    const [surveys, setSurveys] = useState([]);
    const navigate = useNavigate();

    useEffect(() => {
        const currentUser = db.getCurrentUser();
        if (!currentUser || currentUser.role !== 'admin') {
            navigate('/');
            return;
        }
        setUser(currentUser);
        refreshData();
    }, [navigate]);

    const refreshData = () => {
        setRooms(db.getRooms());
        setStats(db.getRoomStats());
        setSurveys(db.getSurveys());
    };

    const handleLogout = () => {
        db.logout();
        navigate('/');
    };

    const handleToggleRoom = (roomId) => {
        // Admin override capability
        const updatedRoom = db.toggleRoomAvailability(roomId, user.id);
        if (updatedRoom) {
            setRooms(prev => prev.map(r => r.id === roomId ? updatedRoom : r));
            setStats(db.getRoomStats());
        }
    };

    if (!user) return null;

    return (
        <div className="dashboard-container">
            <header className="dashboard-header animate-fade-in">
                <div>
                    <div style={{ fontSize: '0.9rem', color: '#6366f1', marginBottom: '0.2rem', fontWeight: 600 }}>ADMINISTRACIÓN</div>
                    <h1>{user.name}</h1>
                    <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>CIF: {user.cif}</div>
                </div>
                <button onClick={handleLogout} className="btn-secondary" style={{ borderColor: '#ef4444', color: '#ef4444' }}>
                    <LogOut size={18} /> Cerrar Sesión
                </button>
            </header>

            <main className="animate-fade-in" style={{ animationDelay: '0.1s' }}>

                {/* STATS */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '2rem' }}>

                    <div>
                        <h2 className="section-title"><BarChart2 size={24} /> Uso de Salas</h2>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
                            {stats.map(stat => (
                                <div key={stat.name} style={{ background: 'white', padding: '1rem', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                                    <span style={{ color: '#64748b' }}>{stat.name}</span>
                                    <strong style={{ color: '#6366f1', fontSize: '1.2rem' }}>{stat.count}</strong>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div>
                        <h2 className="section-title"><MessageSquare size={24} /> Feedback Reciente</h2>
                        <div style={{ maxHeight: '300px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {surveys.length === 0 && <p style={{ color: '#94a3b8' }}>No hay encuestas.</p>}
                            {surveys.map(s => (
                                <div key={s.id} style={{ background: 'white', padding: '1rem', borderRadius: '12px', borderLeft: '4px solid #f472b6', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: '#94a3b8', marginBottom: '0.5rem' }}>
                                        <span>{s.userName}</span>
                                        <span>{new Date(s.timestamp).toLocaleDateString()}</span>
                                    </div>
                                    <div style={{ fontWeight: 'bold', marginBottom: '0.2rem' }}>Calificación: {s.rating}/5</div>
                                    <div style={{ color: '#475569', fontSize: '0.9rem' }}>"{s.comment}"</div>
                                </div>
                            ))}
                        </div>
                    </div>

                </div>

                {/* ROOM MANAGEMENT */}
                <h2 className="section-title" style={{ marginTop: '3rem' }}><Layout size={24} /> Control de Salas</h2>
                <div className="grid-container">
                    {rooms.map(room => (
                        <div key={room.id} className="card" onClick={() => handleToggleRoom(room.id)} style={{ cursor: 'pointer', borderColor: room.available ? '#10b981' : '#f43f5e' }}>
                            <div className="card-icon" style={{ background: 'rgba(255,255,255,0.5)' }}>
                                <Users size={28} />
                            </div>
                            <div className="card-info">
                                <h4>{room.name}</h4>
                                <div className="meta">Cap: {room.capacity} | {room.type}</div>
                                <div style={{ marginTop: '0.5rem' }}>
                                    <div className={`status-badge ${room.available ? 'available' : 'unavailable'}`}>
                                        {room.available ? 'Disponible' : 'Ocupado'}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>

            </main>
        </div>
    );
}
