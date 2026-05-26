import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { CheckCircle, XCircle, Loader, Library, MapPin, User, GraduationCap, ArrowLeft } from 'lucide-react';

export default function KioskRegister() {
    const navigate = useNavigate();
    const [cip, setCip] = useState('');
    const [student, setStudent] = useState(null);
    const [areas, setAreas] = useState({ grouped: {} });
    const [selectedArea, setSelectedArea] = useState(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState(null);
    const [step, setStep] = useState(1); // 1: CIP, 2: Area, 3: Confirm

    useEffect(() => {
        loadAreas();
    }, []);

    const loadAreas = async () => {
        try {
            const data = await api.getAreas();
            setAreas(data);
        } catch (error) {
            console.error('Error cargando áreas:', error);
        }
    };

    const handleCipSubmit = async (e) => {
        e.preventDefault();
        if (!cip.trim()) return;

        setLoading(true);
        setMessage(null);

        try {
            const data = await api.getStudent(cip);
            setStudent(data);
            setStep(2);
        } catch (error) {
            setMessage({ type: 'error', text: error.message });
        } finally {
            setLoading(false);
        }
    };

    const handleAreaSelect = (area) => {
        setSelectedArea(area);
        setStep(3);
    };

    const handleConfirm = async () => {
        setLoading(true);
        setMessage(null);

        try {
            const result = await api.registerAccess(cip, selectedArea.id);
            setMessage({ type: 'success', text: result.message });

            // Redirigir al menú principal después de 4 segundos
            setTimeout(() => {
                navigate('/kiosk');
            }, 300);
        } catch (error) {
            setMessage({ type: 'error', text: error.message });
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setCip('');
        setStudent(null);
        setSelectedArea(null);
        setMessage(null);
        setStep(1);
    };



    return (
        <div className="kiosk-container">
            {/* Header */}
            <header className="kiosk-header">
                <div className="kiosk-logo">
                    <img src="/uees-logo.png" alt="UEES Logo" style={{ height: '60px', width: 'auto' }} />
                    <div>
                        <h1 style={{ color: 'white', margin: 0, fontSize: '1.5rem', fontWeight: 700 }}>Biblioteca UEES</h1>
                        <p style={{ margin: 0, fontSize: '1rem', fontWeight: 500, color: 'rgba(255,255,255,0.7)' }}>Registro de Ingreso</p>
                    </div>
                </div>
                <div className="kiosk-time">
                    {new Date().toLocaleDateString('es-EC', {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                    })}
                </div>
            </header>

            {/* Main Content */}
            <main className="kiosk-main">
                {/* Message Toast */}
                {message && (
                    <div className={`kiosk-toast ${message.type}`}>
                        {message.type === 'success' ? <CheckCircle size={32} /> : <XCircle size={32} />}
                        <span>{message.text}</span>
                    </div>
                )}

                {/* Step 1: CIP Input */}
                {step === 1 && (
                    <div className="kiosk-step animate-fade-in">
                        <h2>Ingresa tu número de CIF</h2>

                        <form onSubmit={handleCipSubmit} className="kiosk-cip-form">
                            <div className="kiosk-cip-display">
                                <input
                                    type="text"
                                    value={cip}
                                    onChange={(e) => {
                                        const val = e.target.value.replace(/\D/g, '');
                                        if (val.length <= 10) setCip(val);
                                    }}
                                    placeholder="2023010846"
                                    className="kiosk-cip-input"
                                    autoFocus
                                />
                            </div>

                            {/* Keypad */}
                            <div className="kiosk-keypad">
                                {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'].map((key) => (
                                    <button
                                        key={key}
                                        type="button"
                                        className={`kiosk-key ${key === 'clear' ? 'key-clear' : ''} ${key === 'back' ? 'key-back' : ''}`}
                                        onClick={() => {
                                            if (key === 'clear') {
                                                setCip('');
                                            } else if (key === 'back') {
                                                setCip(prev => prev.slice(0, -1));
                                            } else {
                                                if (cip.length < 10) {
                                                    setCip(prev => prev + key);
                                                }
                                            }
                                        }}
                                    >
                                        {key === 'clear' ? 'C' : key === 'back' ? '←' : key}
                                    </button>
                                ))}
                            </div>

                            <button
                                type="submit"
                                className="kiosk-btn-primary"
                                disabled={!cip.trim() || loading}
                            >
                                {loading ? <Loader className="spin" size={24} /> : 'Continuar'}
                            </button>
                        </form>

                        <button className="kiosk-btn-secondary" onClick={() => navigate('/kiosk')} style={{ marginTop: '1rem' }}>
                            ← Volver al menú
                        </button>
                    </div>
                )}

                {/* Step 2: Area Selection */}
                {step === 2 && student && (
                    <div className="kiosk-step animate-fade-in">
                        <div className="kiosk-student-info">
                            <User size={48} />
                            <div>
                                <h3>{student.fullName}</h3>
                                <p><GraduationCap size={18} /> {student.career}</p>
                            </div>
                        </div>

                        <h2>Selecciona el área a la que te diriges</h2>

                        <div className="kiosk-areas-grid">
                            {/* Salas de Estudio */}
                            {areas.grouped['Salas de Estudio']?.length > 0 && (
                                <div className="kiosk-area-group">
                                    <h3>Salas de Estudio</h3>
                                    <div className="kiosk-area-list">
                                        {areas.grouped['Salas de Estudio'].map(area => (
                                            <button
                                                key={area.id}
                                                className="kiosk-area-btn"
                                                onClick={() => handleAreaSelect(area)}
                                            >
                                                <MapPin size={24} />
                                                {area.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {/* Otras Áreas */}
                            {areas.grouped['Otras Áreas']?.length > 0 && (
                                <div className="kiosk-area-group">
                                    <h3>Otras Áreas</h3>
                                    <div className="kiosk-area-list">
                                        {areas.grouped['Otras Áreas'].map(area => (
                                            <button
                                                key={area.id}
                                                className="kiosk-area-btn"
                                                onClick={() => handleAreaSelect(area)}
                                            >
                                                <MapPin size={24} />
                                                {area.name}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <button className="kiosk-btn-secondary" onClick={resetForm}>
                            ← Volver
                        </button>
                    </div>
                )}

                {/* Step 3: Confirmation */}
                {step === 3 && student && selectedArea && (
                    <div className="kiosk-step animate-fade-in">
                        <h2>Confirma tu registro</h2>

                        <div className="kiosk-confirm-card">
                            <div className="kiosk-confirm-row">
                                <User size={32} />
                                <div>
                                    <label>Estudiante</label>
                                    <span>{student.fullName}</span>
                                </div>
                            </div>
                            <div className="kiosk-confirm-row">
                                <GraduationCap size={32} />
                                <div>
                                    <label>Carrera</label>
                                    <span>{student.career}</span>
                                </div>
                            </div>
                            <div className="kiosk-confirm-row">
                                <MapPin size={32} />
                                <div>
                                    <label>Área</label>
                                    <span>{selectedArea.name}</span>
                                </div>
                            </div>
                        </div>

                        <div className="kiosk-confirm-buttons">
                            <button
                                className="kiosk-btn-secondary"
                                onClick={() => setStep(2)}
                                disabled={loading}
                            >
                                ← Cambiar área
                            </button>
                            <button
                                className="kiosk-btn-primary kiosk-btn-confirm"
                                onClick={handleConfirm}
                                disabled={loading}
                            >
                                {loading ? <Loader className="spin" size={24} /> : '✓ Confirmar Ingreso'}
                            </button>
                        </div>
                    </div>
                )}
            </main>

            {/* Footer */}
            <footer className="kiosk-footer">
                <a href="/admin" className="kiosk-admin-link">Panel Administrativo</a>
            </footer>
        </div>
    );
}
