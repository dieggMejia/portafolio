import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle, XCircle, Search, DoorOpen, Clock, Calendar, RotateCcw, ArrowLeft, Loader, AlertTriangle } from 'lucide-react';
import { api } from '../services/api';

const ROOM_COLORS = {
  'Sala de estudio 1': 'bg-blue-600',
  'Sala de estudio 2': 'bg-purple-600',
  'Sala de estudio 3': 'bg-orange-600',
  'Sala de estudio Cristiana': 'bg-green-600',
  'Sala Cristiana': 'bg-green-600',
};

export default function KioskCheckIn() {
  const navigate = useNavigate();
  const [cif, setCif] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null); // null | 'found' | 'not_found'
  const [reservation, setReservation] = useState(null);
  const [checkedIn, setCheckedIn] = useState(false);
  const [error, setError] = useState(null);
  
  // Real-time room status
  const [roomAvailability, setRoomAvailability] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  useEffect(() => {
    fetchRoomAvailability();
    const interval = setInterval(fetchRoomAvailability, 30000); // Refrescar cada 30s
    return () => clearInterval(interval);
  }, []);

  const fetchRoomAvailability = async () => {
    setLoadingRooms(true);
    try {
      const rooms = await api.getRoomAvailability();
      setRoomAvailability(rooms);
    } catch (err) {
      console.error('Error cargando disponibilidad de salas:', err);
    } finally {
      setLoadingRooms(false);
    }
  };

  const search = async () => {
    if (!cif.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.checkReservation(cif);
      if (data.found) {
        setReservation(data.reservation);
        setResult('found');
      } else {
        setResult('not_found');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmCheckIn = async () => {
    setLoading(true);
    try {
      await api.confirmCheckIn(reservation.id);
      setCheckedIn(true);
      setTimeout(() => {
        navigate('/kiosk');
      }, 3000);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setCif('');
    setResult(null);
    setReservation(null);
    setCheckedIn(false);
    setError(null);
  };

  return (
    <div className="kiosk-container">
      {/* Header */}
      <header className="kiosk-header">
        <div className="kiosk-logo">
          <img src="/uees-logo.png" alt="UEES Logo" style={{ height: '60px', width: 'auto' }} />
          <div>
            <h1 style={{ color: 'white', margin: 0, fontSize: '1.5rem', fontWeight: 700 }}>Biblioteca UEES</h1>
            <p style={{ margin: 0, fontSize: '1rem', fontWeight: 500, color: 'rgba(255,255,255,0.7)' }}>Acceso a Salas</p>
          </div>
        </div>
        <div className="kiosk-time">
          {new Date().toLocaleDateString('es-EC', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
            hour12: true
          })}
        </div>
      </header>

      <main className="kiosk-main" style={{ flexDirection: 'row', alignItems: 'stretch', padding: '1rem 3rem' }}>
        <div className="animate-fade-in" style={{ display: 'grid', gridTemplateColumns: '1fr 400px', gap: '3rem', width: '100%', maxWidth: '1400px', margin: '0 auto' }}>
          
          {/* PANEL IZQUIERDO: ACCESO */}
          <section style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <AnimatePresence mode="wait">
              {!result && (
                <motion.div key="search"
                  initial={{ opacity: 0, x: -50 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -50 }}
                  className="kiosk-step" style={{ maxWidth: 'none' }}
                >
                  <div className="kiosk-cip-form">
                    <p style={{ color: 'var(--text-muted)', fontSize: '1.2rem', textAlign: 'center', marginBottom: '1.5rem' }}>
                      Ingresa tu CIF para verificar tu reserva de hoy
                    </p>
                    <div className="kiosk-cip-display">
                      <input
                        type="text"
                        placeholder="Ej: 2023010846"
                        value={cif}
                        onChange={e => setCif(e.target.value)}
                        className="kiosk-cip-input"
                        autoFocus
                      />
                    </div>
                    
                    <div className="kiosk-keypad" style={{ marginTop: '1.5rem' }}>
                      {['1','2','3','4','5','6','7','8','9','C','0','←'].map(k => (
                        <button key={k} 
                          className={`kiosk-key ${k === 'C' ? 'key-clear' : k === '←' ? 'key-back' : ''}`}
                          onClick={() => {
                            if (k === '←') setCif(c => c.slice(0, -1));
                            else if (k === 'C') setCif('');
                            else if (cif.length < 10) setCif(c => c + k);
                        }}>
                          {k}
                        </button>
                      ))}
                    </div>

                    <button onClick={search} disabled={!cif.trim() || loading} className="kiosk-btn-primary" style={{ marginTop: '1.5rem' }}>
                      {loading ? <Loader className="spin" size={24} /> : <><Search size={20} /> Buscar reserva</>}
                    </button>

                    <button className="kiosk-btn-secondary" onClick={() => navigate('/kiosk')} style={{ marginTop: '1rem' }}>
                      ← Volver al menú
                    </button>
                  </div>
                </motion.div>
              )}

              {result === 'found' && !checkedIn && reservation && (
                <motion.div key="found"
                  initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                  className="kiosk-step" style={{ maxWidth: 'none' }}
                >
                  <div className="kiosk-confirm-card">
                    <div className={`kiosk-menu-btn-icon ${ROOM_COLORS[reservation.room] || 'bg-slate-700'}`} style={{ width: '80px', height: '80px', margin: '0 auto 1.5rem' }}>
                      <DoorOpen size={48} />
                    </div>
                    <h2 style={{ textAlign: 'center', marginBottom: '1.5rem', fontSize: '2rem' }}>{reservation.room}</h2>
                    <div className="kiosk-confirm-row"><Calendar size={24} /><div><label>Horario</label><span>{reservation.startTime} – {reservation.endTime}</span></div></div>
                    <div className="kiosk-confirm-row"><Clock size={24} /><div><label>Reservado por</label><span>{reservation.name}</span></div></div>
                    <div className="kiosk-confirm-buttons" style={{ marginTop: '2rem' }}>
                      <button onClick={reset} className="kiosk-btn-secondary">Cancelar</button>
                      <button onClick={handleConfirmCheckIn} disabled={loading} className="kiosk-btn-primary kiosk-btn-confirm">
                        {loading ? <Loader className="spin" size={24} /> : <><CheckCircle size={20} /> Confirmar entrada</>}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {checkedIn && (
                <motion.div key="checkedin" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="kiosk-step" style={{ maxWidth: 'none', textAlign: 'center' }}>
                  <div style={{ backgroundColor: 'rgba(255,255,255,0.05)', padding: '3rem', borderRadius: '2rem', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <CheckCircle size={80} color="#22c55e" style={{ marginBottom: '1.5rem' }} />
                    <h2 style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>¡Bienvenido!</h2>
                    <p style={{ fontSize: '1.2rem', color: 'rgba(255,255,255,0.6)', marginBottom: '2rem' }}>Entrada a <strong>{reservation.room}</strong> registrada.</p>
                    <div style={{ padding: '1rem 2rem', backgroundColor: 'var(--primary)', borderRadius: '999px', display: 'inline-block', fontWeight: 700 }}>Hasta las {reservation.endTime}</div>
                  </div>
                </motion.div>
              )}

              {result === 'not_found' && (
                <motion.div key="notfound" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="kiosk-step" style={{ maxWidth: 'none', textAlign: 'center' }}>
                  <div style={{ backgroundColor: 'rgba(255,255,255,0.05)', padding: '3rem', borderRadius: '2rem', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <XCircle size={80} color="#ef4444" style={{ marginBottom: '1.5rem' }} />
                    <h2 style={{ marginBottom: '1rem' }}>Sin reserva activa</h2>
                    <p style={{ color: 'rgba(255,255,255,0.6)', marginBottom: '2rem' }}>No se encontró ninguna reserva confirmada para hoy con el CIF: <strong>{cif}</strong></p>
                    <button onClick={reset} className="kiosk-btn-primary"><RotateCcw size={18} /> Intentar de nuevo</button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* PANEL DERECHO: ESTADO DE SALAS */}
          <aside style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div style={{ marginBottom: '1rem' }}>
              <h2 style={{ color: 'white', fontSize: '1.5rem', fontWeight: 700, margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                <DoorOpen size={28} color="var(--primary)" /> Estatus de Salas
                {loadingRooms && <Loader className="spin" size={18} style={{ opacity: 0.5 }} />}
              </h2>
              <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.9rem', margin: '5px 0 0' }}>Actualizado en tiempo real</p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {roomAvailability.length > 0 ? roomAvailability.map((room) => (
                <div key={room.name} style={{
                  background: 'rgba(255, 255, 255, 0.05)',
                  backdropFilter: 'blur(10px)',
                  border: `1px solid ${room.available ? 'rgba(34, 197, 94, 0.2)' : 'rgba(239, 68, 68, 0.2)'}`,
                  borderRadius: '20px',
                  padding: '1.25rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1rem',
                  position: 'relative',
                  overflow: 'hidden'
                }}>
                  {/* Status Indicator Bar */}
                  <div style={{
                    position: 'absolute',
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: '6px',
                    backgroundColor: room.available ? '#22c55e' : '#ef4444'
                  }} />

                  <div style={{
                    width: '50px', height: '50px', borderRadius: '14px',
                    background: room.available ? 'rgba(34, 197, 94, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', color: room.available ? '#22c55e' : '#ef4444'
                  }}>
                    <DoorOpen size={28} />
                  </div>

                  <div style={{ flex: 1 }}>
                    <h3 style={{ color: 'white', margin: 0, fontSize: '1.1rem', fontWeight: 600 }}>{room.name}</h3>
                    <p style={{ color: room.available ? '#4ade80' : '#f87171', margin: '2px 0 0', fontSize: '0.85rem', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '5px' }}>
                      {room.available ? <><CheckCircle size={14} /> Disponible</> : <><Clock size={14} /> {room.message}</>}
                    </p>
                  </div>

                  {!room.available && room.disponibleDesde && (
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ display: 'block', fontSize: '0.75rem', color: 'rgba(255,255,255,0.4)', textTransform: 'uppercase' }}>Libre a las</span>
                      <span style={{ fontSize: '1.1rem', color: 'white', fontWeight: 700 }}>{room.disponibleDesde}</span>
                    </div>
                  )}
                </div>
              )) : (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'rgba(255,255,255,0.2)' }}>
                  <Loader className="spin" size={40} style={{ marginBottom: '1rem' }} />
                  <p>Cargando disponibilidad...</p>
                </div>
              )}
            </div>

            {/* Note Badge */}
            <div style={{
              marginTop: 'auto',
              background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.1) 0%, rgba(168, 85, 247, 0.1) 100%)',
              border: '1px solid rgba(168, 85, 247, 0.2)',
              borderRadius: '20px',
              padding: '1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '12px'
            }}>
              <AlertTriangle size={20} color="#a855f7" />
              <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '0.85rem', margin: 0, lineHeight: 1.4 }}>
                <strong>Recuerda:</strong> Tu reserva expira si no haces check-in en los primeros 10 min.
              </p>
            </div>
          </aside>

        </div>
      </main>

      {/* Footer */}
      <footer className="kiosk-footer">
        <a href="/admin" className="kiosk-admin-link">Panel Administrativo</a>
      </footer>
    </div>
  );
}
