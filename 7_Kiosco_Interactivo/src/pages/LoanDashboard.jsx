import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import {
    Headphones, Pen, DoorOpen, ArrowLeft, RefreshCw,
    Loader, BarChart3, TrendingUp, AlertCircle,
    CheckCircle, Package, Clock
} from 'lucide-react';

const CARD_CONFIG = {
    'Audífonos': {
        icon: Headphones,
        gradient: 'linear-gradient(135deg, #6366f1 0%, #a855f7 100%)',
        glow: 'rgba(99, 102, 241, 0.4)',
        bgTint: 'rgba(99, 102, 241, 0.08)',
    },
    'Lápiz de pantalla': {
        icon: Pen,
        gradient: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
        glow: 'rgba(16, 185, 129, 0.4)',
        bgTint: 'rgba(16, 185, 129, 0.08)',
    },
    'Salas de estudio': {
        icon: DoorOpen,
        gradient: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
        glow: 'rgba(245, 158, 11, 0.4)',
        bgTint: 'rgba(245, 158, 11, 0.08)',
    },
};

export default function LoanDashboard() {
    const navigate = useNavigate();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Active loans state
    const [activeLoans, setActiveLoans] = useState([]);
    const [loansLoading, setLoansLoading] = useState(true);
    const [returningId, setReturningId] = useState(null);
    const [toast, setToast] = useState(null);

    const loadStats = async () => {
        setLoading(true);
        setError(null);
        try {
            const result = await api.getLoanStats();
            setData(result);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    const loadActiveLoans = async () => {
        setLoansLoading(true);
        try {
            const loans = await api.getActiveLoans();
            setActiveLoans(loans);
        } catch (err) {
            console.error('Error cargando préstamos activos:', err);
        } finally {
            setLoansLoading(false);
        }
    };

    const handleReturn = async (loanId) => {
        setReturningId(loanId);
        try {
            await api.returnLoan(loanId);
            showToast('success', '✅ Equipo devuelto correctamente');
            // Reload both stats and active loans
            await Promise.all([loadActiveLoans(), loadStats()]);
        } catch (err) {
            showToast('error', err.message);
        } finally {
            setReturningId(null);
        }
    };

    const showToast = (type, text) => {
        setToast({ type, text });
        setTimeout(() => setToast(null), 3500);
    };

    const handleRefreshAll = async () => {
        await Promise.all([loadStats(), loadActiveLoans()]);
    };

    useEffect(() => {
        loadStats();
        loadActiveLoans();
    }, []);

    const formatDate = (dateStr) => {
        return new Date(dateStr).toLocaleString('es-EC', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const getTimeSince = (dateStr) => {
        const mins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
        if (mins < 60) return `${mins} min`;
        const hrs = Math.floor(mins / 60);
        if (hrs < 24) return `${hrs}h ${mins % 60}m`;
        return `${Math.floor(hrs / 24)}d ${hrs % 24}h`;
    };

    return (
        <div className="loan-dash-container">
            {/* Toast */}
            {toast && (
                <div className={`kiosk-toast ${toast.type}`}>
                    {toast.type === 'success' ? <CheckCircle size={24} /> : <AlertCircle size={24} />}
                    <span>{toast.text}</span>
                </div>
            )}

            {/* Header */}
            <header className="loan-dash-header">
                <div className="loan-dash-header-left">
                    <button className="loan-dash-back" onClick={() => navigate('/admin')}>
                        <ArrowLeft size={20} />
                        Panel Admin
                    </button>
                    <div className="loan-dash-title-group">
                        <h1><BarChart3 size={28} /> Estadísticas de Préstamos</h1>
                        {data && (
                            <span className="loan-dash-month">
                                {data.month.charAt(0).toUpperCase() + data.month.slice(1)}
                            </span>
                        )}
                    </div>
                </div>
                <button
                    className="loan-dash-refresh"
                    onClick={handleRefreshAll}
                    disabled={loading || loansLoading}
                    title="Actualizar todo"
                >
                    <RefreshCw size={20} className={(loading || loansLoading) ? 'spin' : ''} />
                </button>
            </header>

            {/* Main Content */}
            <main className="loan-dash-main">
                {/* Loading State */}
                {loading && (
                    <div className="loan-dash-loading animate-fade-in">
                        <Loader className="spin" size={56} />
                        <p>Cargando estadísticas...</p>
                    </div>
                )}

                {/* Error State */}
                {error && !loading && (
                    <div className="loan-dash-error animate-fade-in">
                        <AlertCircle size={48} />
                        <h3>Error al cargar datos</h3>
                        <p>{error}</p>
                        <button className="loan-dash-retry" onClick={handleRefreshAll}>
                            Reintentar
                        </button>
                    </div>
                )}

                {/* Stats Cards */}
                {data && !loading && (
                    <>
                        <div className="loan-dash-subtitle animate-fade-in">
                            <h2>Estadísticas de Préstamos — Mes Actual</h2>
                            <p>Resumen de todos los préstamos registrados este mes</p>
                        </div>

                        <div className="loan-dash-cards animate-fade-in">
                            {data.stats.map((stat) => {
                                const config = CARD_CONFIG[stat.itemType] || CARD_CONFIG['Audífonos'];
                                const Icon = config.icon;
                                return (
                                    <div
                                        key={stat.itemType}
                                        className="loan-dash-card"
                                        style={{ '--card-glow': config.glow, '--card-tint': config.bgTint }}
                                    >
                                        <div
                                            className="loan-dash-card-icon"
                                            style={{ background: config.gradient, boxShadow: `0 8px 30px -6px ${config.glow}` }}
                                        >
                                            <Icon size={36} />
                                        </div>
                                        <div className="loan-dash-card-info">
                                            <span className="loan-dash-card-label">{stat.itemType}</span>
                                            <span className="loan-dash-card-count">{stat.count}</span>
                                            <span className="loan-dash-card-desc">préstamos este mes</span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Total Summary */}
                        <div className="loan-dash-total animate-fade-in">
                            <div className="loan-dash-total-inner">
                                <TrendingUp size={28} />
                                <div>
                                    <span className="loan-dash-total-count">{data.totalLoans}</span>
                                    <span className="loan-dash-total-label">Total de préstamos este mes</span>
                                </div>
                            </div>
                        </div>
                    </>
                )}

                {/* ============ ACTIVE LOANS TABLE ============ */}
                {!loading && (
                    <div className="loan-table-section animate-fade-in">
                        <div className="loan-table-header">
                            <div className="loan-table-title">
                                <Package size={24} />
                                <h2>Gestión de Préstamos Activos</h2>
                                <span className="loan-table-badge">{activeLoans.length}</span>
                            </div>
                        </div>

                        {loansLoading ? (
                            <div className="loan-table-loading">
                                <Loader className="spin" size={32} />
                                <span>Cargando préstamos...</span>
                            </div>
                        ) : activeLoans.length === 0 ? (
                            <div className="loan-table-empty">
                                <CheckCircle size={48} />
                                <h3>Sin préstamos activos</h3>
                                <p>Todos los equipos han sido devueltos</p>
                            </div>
                        ) : (
                            <div className="loan-table-wrapper">
                                <table className="loan-table">
                                    <thead>
                                        <tr>
                                            <th>CIP</th>
                                            <th>Estudiante</th>
                                            <th>Artículo</th>
                                            <th>Código Inv.</th>
                                            <th><Clock size={14} /> Fecha/Hora</th>
                                            <th>Tiempo</th>
                                            <th>Acciones</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {activeLoans.map((loan) => (
                                            <tr key={loan.id} className={returningId === loan.id ? 'row-returning' : ''}>
                                                <td><code>{loan.studentCip}</code></td>
                                                <td className="td-name">{loan.studentName}</td>
                                                <td>
                                                    <span className="loan-item-badge">{loan.itemType}</span>
                                                </td>
                                                <td>
                                                    {loan.inventoryCode
                                                        ? <code>{loan.inventoryCode}</code>
                                                        : <span className="td-muted">—</span>
                                                    }
                                                </td>
                                                <td className="td-date">{formatDate(loan.createdAt)}</td>
                                                <td>
                                                    <span className="loan-time-badge">
                                                        {getTimeSince(loan.createdAt)}
                                                    </span>
                                                </td>
                                                <td>
                                                    <button
                                                        className="loan-return-btn"
                                                        onClick={() => handleReturn(loan.id)}
                                                        disabled={returningId === loan.id}
                                                    >
                                                        {returningId === loan.id
                                                            ? <Loader className="spin" size={16} />
                                                            : <CheckCircle size={16} />
                                                        }
                                                        {returningId === loan.id ? 'Procesando...' : 'Marcar como Devuelto'}
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                )}
            </main>

            {/* Footer */}
            <footer className="kiosk-footer">
                <a href="/kiosk" className="kiosk-admin-link">Volver al Kiosco</a>
            </footer>
        </div>
    );
}
