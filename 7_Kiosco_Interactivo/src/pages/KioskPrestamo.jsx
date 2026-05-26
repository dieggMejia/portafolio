import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import TicketPrestamo from '../components/TicketPrestamo';
import {
    Monitor, ArrowLeft, Headphones, Pen, DoorOpen,
    Loader, CheckCircle, XCircle, User, GraduationCap, ArrowRight,
    Lock, Clock, AlertTriangle
} from 'lucide-react';

const CATEGORIES = [
    { id: 'audifonos', label: 'Audífonos', icon: Headphones, code: null, color: 'ingreso' },
    { id: 'lapiz', label: 'Lápiz de pantalla', icon: Pen, code: null, color: 'prestamo' },
    { id: 'salas', label: 'Salas de estudio', icon: DoorOpen, code: null, color: 'salas' },
];

const INVENTORY = {
    audifonos: [
        { code: '14000001', label: 'Audífono 1' },
        { code: '14000002', label: 'Audífono 2' },
        { code: '14000003', label: 'Audífono 3' },
        { code: '14000004', label: 'Audífono 4' },
        { code: '14000005', label: 'Audífono 5' },
        { code: '14000006', label: 'Audífono 6' },
        { code: '14000007', label: 'Audífono 7' },
        { code: '14000008', label: 'Audífono 8' },
    ],
    lapiz: [
        { code: '14000027', label: 'Lápiz 1' },
        { code: '14000028', label: 'Lápiz 2' },
        { code: '14000029', label: 'Lápiz 3' },
        { code: '14000030', label: 'Lápiz 4' },
        { code: '14000031', label: 'Lápiz 5' },
    ],
    salas: [
        { code: '14000036', label: 'Sala de estudio Cristiana' },
        { code: '14000033', label: 'Sala de estudio 1' },
        { code: '14000034', label: 'Sala de estudio 2' },
        { code: '14000035', label: 'Sala de estudio 3' },
    ],
};

export default function KioskPrestamo() {
    const navigate = useNavigate();

    // Step: 1 = categories, 2 = CIF input, 3 = inventory sub-menu
    const [step, setStep] = useState(1);
    const [cip, setCip] = useState('');
    const [student, setStudent] = useState(null);
    const [selectedCategory, setSelectedCategory] = useState(null);
    const [selectedInventoryItem, setSelectedInventoryItem] = useState(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState(null);

    // Busy items state (legacy, keeping for compatibility if needed elsewhere)
    const [busyItems, setBusyItems] = useState([]);

    // Real-time synchronization state
    const [resources, setResources] = useState([]);

    // Room availability state (Google Calendar)
    const [roomAvailability, setRoomAvailability] = useState([]);
    const [loadingRooms, setLoadingRooms] = useState(false);

    // Ticket printing state
    const [showTicket, setShowTicket] = useState(false);
    const [ticketData, setTicketData] = useState(null);

    // Cargar items ocupados y recursos al montar el componente
    useEffect(() => {
        const fetchData = async () => {
            try {
                const [codes, resList] = await Promise.all([
                    api.getBusyItems(),
                    api.getKioskResources()
                ]);
                setBusyItems(codes);
                setResources(resList);
            } catch (err) {
                console.error('Error cargando datos iniciales:', err);
            }
        };
        fetchData();

        // Suscribirse a eventos real-time (SSE)
        const source = api.createSyncEventsSource((data) => {
            if (data.type === 'RESOURCE_AVAILABLE') {
                console.log('🔄 [SSE] Recurso disponible:', data.resource.displayName);

                // Actualizar lista de recursos
                setResources(prev => prev.map(r =>
                    r.kohaItemnumber === data.resource.kohaItemnumber ? data.resource : r
                ));

                // Actualizar busyItems para desbloqueo visual instantáneo
                setBusyItems(prev => prev.filter(code => code !== data.resource.kohaItemnumber));

                // Si es una sala, refrescar disponibilidad de calendario opcionalmente
                if (data.resource.resourceType === 'SALA') {
                    fetchRoomAvailability();
                }

                // Mostrar mensaje de éxito temporal si es necesario
                setMessage({ type: 'success', text: `${data.resource.displayName} ahora está disponible` });
                setTimeout(() => setMessage(null), 3000);
            }
        });

        return () => {
            if (source) source.close();
        };
    }, []);

    // Recargar busy items cuando se vuelve al paso de inventario
    const refreshBusyItems = async () => {
        try {
            const codes = await api.getBusyItems();
            setBusyItems(codes);
        } catch (err) {
            console.error('Error recargando items ocupados:', err);
        }
    };

    // ---- Fetch room availability from Google Calendar ----
    const fetchRoomAvailability = async () => {
        setLoadingRooms(true);
        try {
            const rooms = await api.getRoomAvailability();
            setRoomAvailability(rooms);
        } catch (err) {
            console.error('Error cargando disponibilidad de salas:', err);
            setRoomAvailability([]);
        } finally {
            setLoadingRooms(false);
        }
    };

    // ---- Force Sync with Koha (Anti-False Blocks) ----
    const handleForceSync = async () => {
        console.log('🔄 [Kiosk] Sincronización forzada activada...');
        try {
            await api.forceSync();
            const resList = await api.getKioskResources();
            setResources(resList);
        } catch (err) {
            console.error('Error en forceSync:', err);
        }
    };

    // Manejar el "Despertar" del Kiosco (Carga o Foco)
    useEffect(() => {
        const onWake = () => {
            console.log('☀️ [Kiosk] Regresando de inactividad, sincronizando...');
            handleForceSync();
            fetchRoomAvailability();
        };

        window.addEventListener('focus', onWake);
        // Sincronización inicial al cargar
        handleForceSync();

        return () => window.removeEventListener('focus', onWake);
    }, []);

    // Helper: get room status for a sala item
    const getRoomStatus = (itemLabel) => {
        return roomAvailability.find(r => r.name === itemLabel) || null;
    };

    // ---- Step 1: Select category ----
    const handleCategorySelect = async (cat) => {
        setSelectedCategory(cat);
        if (cat.code) {
            // Direct item — check if busy from DB resources
            const resource = resources.find(r => r.kohaItemnumber === cat.code);
            const isBusy = resource ? !resource.isAvailable : false;

            if (isBusy) {
                setMessage({ type: 'error', text: 'Este artículo ya se encuentra en préstamo' });
                return;
            }
            setSelectedInventoryItem({ code: cat.code, label: cat.label });
            setStep(2);
        } else {
            // Has sub-menu — refresh busy items and show inventory
            if (cat.id === 'salas') {
                navigate('/kiosk/checkin');
                return;
            }
            await refreshBusyItems();
            setStep(3);
        }
    };

    // ---- Step 3: Select inventory item, then go to CIF ----
    const handleInventorySelect = (item) => {
        setSelectedInventoryItem(item);
        setStep(2);
    };

    // ---- Step 2: Validate student and submit ----
    const handleCipSubmit = async (e) => {
        e.preventDefault();
        if (!cip.trim()) return;
        setLoading(true);
        setMessage(null);

        try {
            const data = await api.getStudent(cip);
            setStudent(data);

            // Student valid → submit loan immediately
            const itemType = selectedCategory.label;
            const inventoryCode = selectedInventoryItem.code;
            const result = await api.registerLoan(cip, itemType, inventoryCode);

            setLoading(false);

            // Calcular hora de devolución (1h 50m)
            const returnDate = new Date(new Date().getTime() + 110 * 60000);
            const returnTimeStr = returnDate.toLocaleTimeString('es-SV', { hour: '2-digit', minute: '2-digit' });

            // Redirigir a pantalla de éxito inmediatamente
            navigate('/kiosk/success', {
                state: {
                    equipmentName: selectedInventoryItem.label,
                    returnTime: returnTimeStr
                }
            });

            // Prepare ticket data and trigger print (still happens in background)
            const now = new Date();
            setTicketData({
                cip,
                studentName: data.fullName || data.name || '',
                career: data.career || '',
                itemType,
                inventoryCode,
                fecha: now.toLocaleString('es-EC', {
                    day: '2-digit', month: 'short', year: 'numeric',
                    hour: '2-digit', minute: '2-digit'
                })
            });
            setShowTicket(true);

        } catch (error) {
            setMessage({ type: 'error', text: error.message });
            setLoading(false);
        }
    };

    // ---- After print ----
    const handlePrintDone = () => {
        setShowTicket(false);
        setTicketData(null);
        navigate('/kiosk');
    };

    // ---- Reset ----
    const resetForm = () => {
        setCip('');
        setStudent(null);
        setSelectedCategory(null);
        setSelectedInventoryItem(null);
        setMessage(null);
        setStep(1);
        setLoading(false);
    };

    return (
        <div className="kiosk-container">
            {/* Header */}
            <header className="kiosk-header">
                <div className="kiosk-logo">
                    <img src="/uees-logo.png" alt="UEES Logo" style={{ height: '60px', width: 'auto' }} />
                    <div>
                        <h1 style={{ color: 'white', margin: 0, fontSize: '1.5rem', fontWeight: 700 }}>Biblioteca UEES</h1>
                        <p style={{ margin: 0, fontSize: '1rem', fontWeight: 500, color: 'rgba(255,255,255,0.7)' }}>Préstamo de Equipo</p>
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
                {/* Toast */}
                {message && (
                    <div className={`kiosk-toast ${message.type}`}>
                        {message.type === 'success' ? <CheckCircle size={32} /> : <XCircle size={32} />}
                        <span>{message.text}</span>
                    </div>
                )}

                {/* ============ STEP 1: Category Selection (Glassmorphism) ============ */}
                {step === 1 && (
                    <>
                        <div className="kiosk-menu-welcome animate-fade-in">
                            <h2 className="kiosk-menu-title">¿Qué deseas solicitar?</h2>
                            <p className="kiosk-menu-subtitle">Selecciona una categoría para continuar</p>
                        </div>

                        <div className="kiosk-menu-grid animate-fade-in" style={{ gridTemplateColumns: 'repeat(3, 1fr)', maxWidth: '960px' }}>
                            {CATEGORIES.map((cat) => {
                                const Icon = cat.icon;
                                // Lógica estricta de bloqueo en categorías principales
                                const resource = cat.code ? resources.find(r => r.kohaItemnumber === cat.code) : null;
                                const isBusy = resource ? !resource.isAvailable : false;

                                return (
                                    <button
                                        key={cat.id}
                                        className={`kiosk-menu-btn ${isBusy ? 'kiosk-btn-busy' : ''}`}
                                        onClick={() => handleCategorySelect(cat)}
                                        disabled={isBusy}
                                        style={!isBusy ? { opacity: 1, pointerEvents: 'auto' } : {}}
                                    >
                                        <div className={`kiosk-menu-btn-icon ${isBusy ? 'busy' : cat.color}`}>
                                            {isBusy ? <Lock size={56} /> : <Icon size={56} />}
                                        </div>
                                        <div className="kiosk-menu-btn-content">
                                            <span className="kiosk-menu-btn-label">
                                                {cat.label}
                                                {isBusy && <span className="kiosk-busy-tag">(Ocupado)</span>}
                                            </span>
                                            {/* Contador de unidades disponibles */}
                                            {cat.id !== 'salas' && (
                                                <span className="kiosk-menu-btn-count">
                                                    {resources.filter(r => r.resourceType === (cat.id === 'audifonos' ? 'AUDIFONOS' : 'LAPICES') && r.isAvailable).length} disponibles
                                                </span>
                                            )}
                                            {cat.id === 'salas' && (
                                                <span className="kiosk-menu-btn-count">
                                                    {resources.filter(r => r.resourceType === 'SALA' && r.isAvailable).length} disponibles
                                                </span>
                                            )}
                                        </div>
                                        {!isBusy && <ArrowRight size={24} className="kiosk-menu-btn-arrow" />}
                                    </button>
                                );
                            })}
                        </div>

                        <button
                            className="kiosk-btn-secondary"
                            onClick={() => navigate('/kiosk')}
                            style={{ marginTop: '2rem', color: 'rgba(255,255,255,0.6)', borderColor: 'rgba(255,255,255,0.2)' }}
                        >
                            ← Volver al menú principal
                        </button>
                    </>
                )}

                {/* ============ STEP 3: Inventory Sub-menu (Glassmorphism) ============ */}
                {step === 3 && selectedCategory && (
                    <>
                        <div className="kiosk-menu-welcome animate-fade-in">
                            <h2 className="kiosk-menu-title">
                                {selectedCategory.id === 'lapiz' ? 'Selecciona el lápiz'
                                    : selectedCategory.id === 'audifonos' ? 'Selecciona el audífono'
                                        : 'Selecciona la sala'}
                            </h2>
                            <p className="kiosk-menu-subtitle">
                                {selectedCategory.id === 'salas'
                                    ? 'Estado en tiempo real vía TuCalendi'
                                    : 'Toca la opción que deseas solicitar'}
                            </p>
                        </div>

                        {loadingRooms && selectedCategory.id === 'salas' && (
                            <div className="animate-fade-in" style={{ textAlign: 'center', padding: '2rem' }}>
                                <Loader className="spin" size={48} style={{ color: 'var(--primary)', marginBottom: '1rem' }} />
                                <p style={{ color: 'rgba(255,255,255,0.7)' }}>Consultando disponibilidad...</p>
                            </div>
                        )}

                        <div className="kiosk-menu-grid animate-fade-in" style={{ maxWidth: '960px' }}>
                            {INVENTORY[selectedCategory.id]?.map((item) => {
                                // Lógica Estricta de Disponibilidad (Koha DB)
                                const resource = resources.find(r => r.kohaItemnumber === item.code);
                                const isBusy = resource ? !resource.isAvailable : false;

                                const isSala = selectedCategory.id === 'salas';
                                const roomStatus = isSala ? getRoomStatus(item.label) : null;
                                // Para salas, el bloqueo visual solo ocurre si Koha dice que está ocupado
                                // O si Google Calendar tiene una reserva activa (roomStatus.available === false)
                                const isReserved = roomStatus && !roomStatus.available;
                                const isLimited = roomStatus && roomStatus.status === 'LIMITADA';

                                // ELIMINAR BLOQUEOS FALSOS: Prioridad Absoluta a la Disponibilidad de Koha
                                // El usuario pide que si está disponible en Koha, sea brillante e interactivo.
                                // La reserva de calendario se vuelve informativa.
                                const isDisabled = isBusy;
                                const Icon = selectedCategory.icon;

                                // Color base: gris apagado si está ocupado, o el color de la categoría si está disponible
                                const backgroundColorClasses = isDisabled ? 'bg-slate-700' : selectedCategory.color;

                                return (
                                    <button
                                        key={item.code}
                                        className={`kiosk-menu-btn ${isDisabled ? 'kiosk-btn-busy-overlay-parent' : ''} ${isLimited ? 'kiosk-btn-limited' : ''}`}
                                        onClick={() => {
                                            if (!isDisabled) handleInventorySelect(item);
                                        }}
                                        disabled={isDisabled}
                                        style={isDisabled ? { pointerEvents: 'none' } : {}}
                                    >
                                        {/* Overlay de Bloqueo / Ocupado */}
                                        {isDisabled && (
                                            <div className="kiosk-overlay-busy">
                                                <Lock size={64} style={{ marginBottom: '10px' }} />
                                                <span style={{ fontSize: '1.5rem', fontWeight: 'bold', letterSpacing: '2px' }}>OCUPADO</span>
                                            </div>
                                        )}

                                        <div className={`kiosk-menu-btn-icon ${isLimited ? 'limited' : backgroundColorClasses}`}>
                                            {isLimited ? <Clock size={44} /> : <Icon size={44} />}
                                        </div>
                                        <span className="kiosk-menu-btn-label" style={{ fontSize: '1.15rem' }}>
                                            {resource?.displayName || item.label}
                                        </span>

                                        {/* Room status badges */}
                                        {isSala && roomStatus && (
                                            <div className="kiosk-room-status-container">
                                                {isDisabled ? (
                                                    <span className="kiosk-room-badge reservada" style={{ opacity: 0 }}>
                                                        {/* Badge invisible para mantener espaciado, el texto ya está en el overlay */}
                                                    </span>
                                                ) : (
                                                    <span className={`kiosk-room-badge ${roomStatus ? roomStatus.status.toLowerCase() : 'disponible'}`}>
                                                        {(!roomStatus || roomStatus.status === 'DISPONIBLE') && <><CheckCircle size={14} /> Disponible</>}
                                                        {roomStatus?.status === 'RESERVADA' && <><Lock size={14} /> Reservada</>}
                                                        {roomStatus?.status === 'LIMITADA' && <><AlertTriangle size={14} /> {roomStatus.message}</>}
                                                    </span>
                                                )}
                                                {!isDisabled && roomStatus?.available === false && roomStatus.disponibleDesde && (
                                                    <p className="kiosk-room-available-at">
                                                        Disponible a partir de las: <span className="highlight">{roomStatus.disponibleDesde}</span>
                                                    </p>
                                                )}
                                            </div>
                                        )}

                                        {!isSala && (
                                            <span className="kiosk-menu-btn-desc">
                                                Código: {item.code} {isDisabled && '(No disponible)'}
                                            </span>
                                        )}

                                        {!isDisabled && <ArrowRight size={24} className="kiosk-menu-btn-arrow" />}
                                    </button>
                                );
                            })}
                        </div>

                        <button
                            className="kiosk-btn-secondary"
                            onClick={() => { setSelectedCategory(null); setStep(1); }}
                            style={{ marginTop: '2rem', color: 'rgba(255,255,255,0.6)', borderColor: 'rgba(255,255,255,0.2)' }}
                        >
                            ← Volver a categorías
                        </button>
                    </>
                )}

                {/* ============ STEP 2: CIF Input ============ */}
                {step === 2 && !loading && (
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
                                {loading ? <Loader className="spin" size={24} /> : 'Confirmar Préstamo'}
                            </button>
                        </form>

                        <button
                            className="kiosk-btn-secondary"
                            onClick={() => {
                                setCip('');
                                setMessage(null);
                                // Go back to inventory or categories
                                if (selectedCategory?.code) {
                                    setStep(1); // Direct item, go to categories
                                } else {
                                    setStep(3); // Has sub-menu, go back to inventory
                                }
                            }}
                            style={{ marginTop: '1rem' }}
                        >
                            ← Volver
                        </button>
                    </div>
                )}

                {/* Loading overlay */}
                {loading && step === 2 && (
                    <div className="kiosk-step animate-fade-in" style={{ textAlign: 'center' }}>
                        <Loader className="spin" size={64} style={{ color: 'var(--primary)', marginBottom: '1.5rem' }} />
                        <h2>Procesando solicitud...</h2>
                    </div>
                )}
            </main>

            {/* Footer */}
            <footer className="kiosk-footer">
                <a href="/admin" className="kiosk-admin-link">Panel Administrativo</a>
            </footer>

            {/* Thermal Ticket — only visible in print */}
            {showTicket && ticketData && (
                <TicketPrestamo
                    cip={ticketData.cip}
                    studentName={ticketData.studentName}
                    career={ticketData.career}
                    itemType={ticketData.itemType}
                    inventoryCode={ticketData.inventoryCode}
                    fecha={ticketData.fecha}
                    onPrintDone={handlePrintDone}
                />
            )}
        </div>
    );
}
