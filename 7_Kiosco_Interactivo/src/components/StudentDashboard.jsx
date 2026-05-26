import React, { useEffect, useState } from 'react';
import { db } from '../services/database';
import { useNavigate } from 'react-router-dom';
import { Layout, LogOut, CheckCircle, XCircle, Users, ClipboardList, MapPin, ChevronRight, ChevronLeft } from 'lucide-react';

export default function StudentDashboard() {
    const [user, setUser] = useState(null);
    const [rooms, setRooms] = useState([]);
    const [selectedRoomId, setSelectedRoomId] = useState(null);
    const [showSurvey, setShowSurvey] = useState(false);
    const [showChat, setShowChat] = useState(false);
    const [surveyData, setSurveyData] = useState({ rating: 5, comment: '' });
    const navigate = useNavigate();

    useEffect(() => {
        const currentUser = db.getCurrentUser();
        if (!currentUser || currentUser.role !== 'student') {
            navigate('/');
            return;
        }
        setUser(currentUser);
        setRooms(db.getRooms());
    }, [navigate]);

    const handleLogout = () => {
        db.logout();
        navigate('/');
    };

    const handleBookRoom = (room) => {
        if (!room.available) {
            alert("Esta sala ya está ocupada. Por favor selecciona otra.");
            return;
        }
        if (window.confirm(`¿Confirmar uso de: ${room.name}?`)) {
            const updatedRoom = db.toggleRoomAvailability(room.id, user.id);
            if (updatedRoom) {
                setRooms(prev => prev.map(r => r.id === room.id ? updatedRoom : r));
                alert(`¡Has ocupado exitosamente: ${room.name}!`);
            }
        }
    };

    const handleSurveySubmit = (e) => {
        e.preventDefault();
        db.submitSurvey({
            userId: user.id,
            userName: user.name,
            ...surveyData
        });
        alert('¡Gracias por tu opinión!');
        setShowSurvey(false);
        setSurveyData({ rating: 5, comment: '' });
    };

    if (!user) return null;

    return (
        <div className="dashboard-container">
            <header className="dashboard-header animate-fade-in">
                <div>
                    <div style={{ fontSize: '0.9rem', color: '#ec4899', marginBottom: '0.2rem', fontWeight: 600 }}>PANEL ESTUDIANTE</div>
                    <h1>{user.name}</h1>
                    <div style={{ fontSize: '0.8rem', color: '#94a3b8' }}>{user.career}</div>
                </div>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button onClick={() => setShowSurvey(true)} className="btn-secondary">
                        <ClipboardList size={18} /> Encuesta
                    </button>
                    <button onClick={handleLogout} className="btn-secondary" style={{ borderColor: '#ef4444', color: '#ef4444' }}>
                        <LogOut size={18} /> Salir
                    </button>
                </div>
            </header>

            {/* SURVEY MODAL */}
            {showSurvey && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
                }}>
                    <div className="card" style={{ width: '400px', flexDirection: 'column', animation: 'fadeIn 0.3s' }}>
                        <h3 style={{ margin: 0, marginBottom: '1rem' }}>Encuesta Mensual</h3>
                        <form onSubmit={handleSurveySubmit} style={{ width: '100%' }}>
                            <div className="form-group">
                                <label>Satisfacción (1-5)</label>
                                <input
                                    type="number" min="1" max="5"
                                    value={surveyData.rating}
                                    onChange={e => setSurveyData({ ...surveyData, rating: e.target.value })}
                                />
                            </div>
                            <div className="form-group">
                                <label>Comentarios</label>
                                <textarea
                                    value={surveyData.comment}
                                    onChange={e => setSurveyData({ ...surveyData, comment: e.target.value })}
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: '8px' }}
                                />
                            </div>
                            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                <button type="submit" className="btn-primary" style={{ padding: '0.5rem' }}>Enviar</button>
                                <button type="button" onClick={() => setShowSurvey(false)} className="btn-secondary">Cancelar</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            <main className="animate-fade-in" style={{ animationDelay: '0.1s' }}>

                <h2 className="section-title">
                    <Layout size={24} />
                    Selecciona tu Sala
                </h2>

                {/* HORIZONTAL SCROLL BAR */}
                <div className="scroll-container-wrapper">
                    <div className="scroll-container">
                        {rooms.map(room => (
                            <div
                                key={room.id}
                                className={`scroll-item ${selectedRoomId === room.id ? 'selected' : ''}`}
                                onClick={() => setSelectedRoomId(room.id)}
                            >
                                <div className="icon-circle">
                                    <Users size={20} />
                                </div>
                                <div className="room-name">{room.name}</div>
                                <div className={`status-dot ${room.available ? 'green' : 'red'}`}></div>
                            </div>
                        ))}
                    </div>
                </div>

                {/* SELECTED ROOM DETAILS VIEW */}
                <div style={{ marginTop: '2rem' }}>
                    {selectedRoomId ? (
                        (() => {
                            const room = rooms.find(r => r.id === selectedRoomId);
                            if (!room) return null;
                            return (
                                <div className="card" style={{ maxWidth: '600px', margin: '0 auto', animation: 'fadeIn 0.3s', border: '2px solid #6366f1' }}>
                                    <div className="card-info" style={{ textAlign: 'center' }}>
                                        <h3 style={{ fontSize: '1.5rem', marginBottom: '0.5rem' }}>{room.name}</h3>
                                        <div className="meta" style={{ justifyContent: 'center', display: 'flex', gap: '1rem' }}>
                                            <span>{room.type}</span>
                                            <span>•</span>
                                            <span>Capacidad: {room.capacity}</span>
                                        </div>

                                        <div className="features-list" style={{ justifyContent: 'center', margin: '1rem 0' }}>
                                            {room.features.map(f => (
                                                <span key={f} className="feature-tag">{f}</span>
                                            ))}
                                        </div>

                                        <button
                                            className={`btn-primary ${!room.available ? 'disabled' : ''}`}
                                            onClick={() => handleBookRoom(room)}
                                            disabled={!room.available}
                                            style={{
                                                opacity: room.available ? 1 : 0.5,
                                                cursor: room.available ? 'pointer' : 'not-allowed',
                                                background: room.available ? 'var(--primary-gradient)' : '#ccc'
                                            }}
                                        >
                                            {room.available ? 'OCUPAR AHORA' : 'SALA OCUPADA'}
                                        </button>
                                    </div>
                                </div>
                            );
                        })()
                    ) : (
                        <div style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8', border: '2px dashed #cbd5e1', borderRadius: '16px' }}>
                            <MapPin size={48} style={{ marginBottom: '1rem', opacity: 0.5 }} />
                            <p>Selecciona una sala de la barra superior para registrar tu entrada.</p>
                        </div>
                    )}
                </div>

            </main>

            {/* FLOATING CHAT BUTTON */}
            {!showChat && (
                <button
                    className="floating-chat-btn animate-fade-in"
                    onClick={() => setShowChat(true)}
                    title="Asistente de Reservas"
                >
                    <MessageCircle size={28} />
                </button>
            )}

            {/* CHAT WINDOW */}
            {showChat && (
                <div style={{ position: 'fixed', bottom: '20px', right: '20px', zIndex: 1000 }}>
                    <ChatAssistant onClose={() => setShowChat(false)} />
                </div>
            )}
        </div>
    );
}
