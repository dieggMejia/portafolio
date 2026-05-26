import { useNavigate } from 'react-router-dom';
import { Library, Monitor, RotateCcw, ArrowRight } from 'lucide-react';

export default function KioskMenu() {
    const navigate = useNavigate();

    return (
        <div className="kiosk-container">
            {/* Header */}
            <header className="kiosk-header">
                <div className="kiosk-logo">
                    <img src="/uees-logo.png" alt="UEES Logo" style={{ height: '80px', width: 'auto' }} />
                    <h1 style={{ color: 'white', margin: 0, fontSize: '2rem', fontWeight: 700 }}>Biblioteca UEES</h1>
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
                <div className="kiosk-menu-welcome animate-fade-in">
                    <h2 className="kiosk-menu-title">Bienvenido</h2>
                    <p className="kiosk-menu-subtitle">Selecciona una opción para continuar</p>
                </div>

                <div className="kiosk-menu-grid animate-fade-in" style={{ gridTemplateColumns: 'repeat(3, 1fr)', maxWidth: '960px' }}>
                    {/* Ingreso a Biblioteca */}
                    <button
                        className="kiosk-menu-btn"
                        onClick={() => navigate('/kiosk/ingreso')}
                    >
                        <div className="kiosk-menu-btn-icon ingreso">
                            <Library size={56} />
                        </div>
                        <span className="kiosk-menu-btn-label">Ingreso a Biblioteca</span>
                        <span className="kiosk-menu-btn-desc">Registra tu entrada con tu número de CIF</span>
                        <ArrowRight size={24} className="kiosk-menu-btn-arrow" />
                    </button>

                    {/* Préstamo de Equipo */}
                    <button
                        className="kiosk-menu-btn"
                        onClick={() => navigate('/kiosk/prestamo')}
                    >
                        <div className="kiosk-menu-btn-icon prestamo">
                            <Monitor size={56} />
                        </div>
                        <span className="kiosk-menu-btn-label">Préstamo de Equipo</span>
                        <span className="kiosk-menu-btn-desc">Solicita equipos y recursos disponibles</span>
                        <ArrowRight size={24} className="kiosk-menu-btn-arrow" />
                    </button>

                    {/* Devolución de Equipo */}
                    <button
                        className="kiosk-menu-btn"
                        onClick={() => navigate('/kiosk/devolucion')}
                    >
                        <div className="kiosk-menu-btn-icon salas">
                            <RotateCcw size={56} />
                        </div>
                        <span className="kiosk-menu-btn-label">Devolución de Equipo</span>
                        <span className="kiosk-menu-btn-desc">Escanea el código para devolver un ítem</span>
                        <ArrowRight size={24} className="kiosk-menu-btn-arrow" />
                    </button>
                </div>
            </main>

            {/* Footer */}
            <footer className="kiosk-footer">
                <a href="/admin" className="kiosk-admin-link">Panel Administrativo</a>
            </footer>
        </div>
    );
}
