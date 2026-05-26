import { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { CheckCircle, Clock, Home, ArrowRight } from 'lucide-react';

export default function KioskLoanSuccess() {
    const navigate = useNavigate();
    const location = useLocation();

    const { equipmentName, returnTime } = location.state || {
        equipmentName: 'Equipo',
        returnTime: new Date(new Date().getTime() + 110 * 60000).toLocaleTimeString('es-SV', { hour: '2-digit', minute: '2-digit' })
    };

    useEffect(() => {
        const timer = setTimeout(() => {
            navigate('/kiosk');
        }, 300);

        return () => clearTimeout(timer);
    }, [navigate]);

    return (
        <div className="kiosk-container animate-fade-in">
            <div className="kiosk-glass-panel success-panel">
                <div className="success-header">
                    <div className="success-icon-wrapper">
                        <CheckCircle size={80} className="success-icon" />
                    </div>
                    <h1 className="success-title">¡Préstamo Exitoso!</h1>
                    <p className="success-subtitle">Tu solicitud ha sido procesada correctamente</p>
                </div>

                <div className="success-details">
                    <div className="detail-item">
                        <span className="detail-label">Equipo:</span>
                        <span className="detail-value">{equipmentName}</span>
                    </div>
                    <div className="detail-item highlighting">
                        <Clock size={24} className="detail-icon" />
                        <span className="detail-label">Hora de devolución:</span>
                        <span className="detail-value">{returnTime}</span>
                    </div>
                </div>

                <div className="success-footer">
                    <button
                        className="kiosk-btn-primary success-btn"
                        onClick={() => navigate('/kiosk')}
                    >
                        <span>Finalizar</span>
                        <ArrowRight size={24} />
                    </button>
                </div>
            </div>
        </div>
    );
}
