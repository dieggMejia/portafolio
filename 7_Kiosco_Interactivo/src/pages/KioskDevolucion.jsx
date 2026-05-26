import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import {
    RotateCcw, ArrowLeft, CheckCircle, XCircle, Loader, Library, ScanBarcode
} from 'lucide-react';

export default function KioskDevolucion() {
    const navigate = useNavigate();
    const inputRef = useRef(null);
    const [barcode, setBarcode] = useState('');
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null); // { type: 'success' | 'error', text, resourceName? }

    // Auto-focus en el input al montar
    useEffect(() => {
        inputRef.current?.focus();
    }, []);

    // Re-focus o redirección después de mostrar resultado
    useEffect(() => {
        if (result) {
            const timer = setTimeout(() => {
                if (result.type === 'success') {
                    navigate('/kiosk');
                } else {
                    setResult(null);
                    setBarcode('');
                    inputRef.current?.focus();
                }
            }, result.type === 'success' ? 300 : 5000);
            return () => clearTimeout(timer);
        }
    }, [result, navigate]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        const code = barcode.trim();
        if (!code) return;

        setLoading(true);
        setResult(null);

        try {
            console.log("Enviando barcode para devolución:", code);
            const data = await api.checkinBarcode(code);
            console.log("Respuesta exitosa API checkin:", data);
            setResult({
                type: 'success',
                text: data.message || 'Devolución exitosa',
                resourceName: data.resourceName
            });
        } catch (error) {
            console.error("Error en devolución UI:", error);
            setResult({
                type: 'error',
                text: typeof error.message === 'string' ? error.message : JSON.stringify(error)
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="kiosk-container">
            {/* Header */}
            <header className="kiosk-header">
                <div className="kiosk-logo">
                    <img src="/uees-logo.png" alt="UEES Logo" style={{ height: '60px', width: 'auto' }} />
                    <div>
                        <h1 style={{ color: 'white', margin: 0, fontSize: '1.5rem', fontWeight: 700 }}>Biblioteca UEES</h1>
                        <p style={{ margin: 0, fontSize: '1rem', fontWeight: 500, color: 'rgba(255,255,255,0.7)' }}>Devolución de Equipo</p>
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

            <main className="kiosk-main">
                {/* Toast de resultado */}
                {result && (
                    <div className={`kiosk-toast ${result.type}`}>
                        {result.type === 'success' ? <CheckCircle size={32} /> : <XCircle size={32} />}
                        <span>{result.text}</span>
                    </div>
                )}

                {/* Vista principal: Input de código de barras */}
                <div className="kiosk-step animate-fade-in">
                    <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                        <ScanBarcode size={64} style={{ color: 'var(--primary)', marginBottom: '1rem' }} />
                        <h2>Escanea el código de barras del equipo</h2>
                        <p style={{ color: 'rgba(255,255,255,0.6)', fontSize: '1.1rem', marginTop: '0.5rem' }}>
                            Coloca el lector sobre el código de barras del ítem a devolver
                        </p>
                    </div>

                    <form onSubmit={handleSubmit} className="kiosk-cip-form">
                        <div className="kiosk-cip-display">
                            <input
                                ref={inputRef}
                                type="text"
                                value={barcode}
                                onChange={(e) => setBarcode(e.target.value)}
                                placeholder="Escanear o escribir código..."
                                className="kiosk-cip-input"
                                autoFocus
                                disabled={loading}
                                style={{ fontSize: '1.8rem', letterSpacing: '2px' }}
                            />
                        </div>

                        {/* Teclado numérico para entrada manual */}
                        <div className="kiosk-keypad">
                            {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'back'].map((key) => (
                                <button
                                    key={key}
                                    type="button"
                                    className={`kiosk-key ${key === 'clear' ? 'key-clear' : ''} ${key === 'back' ? 'key-back' : ''}`}
                                    onClick={() => {
                                        if (key === 'clear') {
                                            setBarcode('');
                                        } else if (key === 'back') {
                                            setBarcode(prev => prev.slice(0, -1));
                                        } else {
                                            setBarcode(prev => prev + key);
                                        }
                                    }}
                                    disabled={loading}
                                >
                                    {key === 'clear' ? 'C' : key === 'back' ? '←' : key}
                                </button>
                            ))}
                        </div>

                        <button
                            type="submit"
                            className="kiosk-btn-primary"
                            disabled={!barcode.trim() || loading}
                        >
                            {loading ? <Loader className="spin" size={24} /> : '✓ Procesar Devolución'}
                        </button>
                    </form>

                    <button
                        className="kiosk-btn-secondary"
                        onClick={() => navigate('/kiosk')}
                        style={{ marginTop: '1rem' }}
                    >
                        ← Volver al menú principal
                    </button>
                </div>

                {/* Loading overlay */}
                {loading && (
                    <div className="kiosk-step animate-fade-in" style={{ textAlign: 'center', position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.7)', zIndex: 100 }}>
                        <Loader className="spin" size={64} style={{ color: 'var(--primary)', marginBottom: '1.5rem' }} />
                        <h2>Procesando devolución...</h2>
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
