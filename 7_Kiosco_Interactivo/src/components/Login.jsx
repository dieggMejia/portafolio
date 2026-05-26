import React, { useState } from 'react';
import { db } from '../services/database';
import { useNavigate } from 'react-router-dom';
import { ScanFace } from 'lucide-react';

export default function Login() {
    const [cif, setCif] = useState('');
    const [error, setError] = useState('');
    const navigate = useNavigate();

    const handleAccess = (e) => {
        e.preventDefault();
        setError('');

        // Check if empty
        if (!cif.trim()) {
            setError("Por favor ingrese un CIF");
            return;
        }

        try {
            const user = db.loginByCIF(cif);
            if (user) {
                if (user.role === 'admin') {
                    navigate('/admin');
                } else {
                    navigate('/student');
                }
            } else {
                // Verify if it's potentially a new user
                // For this flow, if not found, we suggest registering
                if (window.confirm('CIF no encontrado. ¿Deseas registrar un nuevo estudiante?')) {
                    navigate('/register');
                } else {
                    setError('CIF no registrado en el sistema.');
                }
            }
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div className="login-container">
            <div className="login-card">
                <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1rem', color: '#6366f1' }}>
                    <ScanFace size={48} />
                </div>
                <h2>Acceso a Salas</h2>
                <p style={{ textAlign: 'center', color: '#64748b', marginBottom: '2rem' }}>
                    Ingrese su Código de Identificación (CIF) para registrar su ingreso o uso de espacios.
                </p>
                <form onSubmit={handleAccess}>
                    <div className="form-group">
                        <label style={{ marginLeft: '4px', marginBottom: '8px', display: 'block', color: '#475569' }}>CIF Estudiante / Administrativo</label>
                        <input
                            type="text"
                            value={cif}
                            onChange={(e) => setCif(e.target.value)}
                            placeholder="Ej: 20230150"
                            required
                            autoFocus
                        />
                    </div>
                    {error && <p className="error-message" style={{ marginTop: '1rem' }}>{error}</p>}
                    <button type="submit" className="btn-primary" style={{ marginTop: '2rem' }}>
                        Verificar Acceso
                    </button>
                </form>

                <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
                    <button
                        type="button"
                        onClick={() => navigate('/register')}
                        style={{ background: 'none', border: 'none', color: '#6366f1', textDecoration: 'underline', cursor: 'pointer', fontSize: '0.9rem' }}
                    >
                        ¿Eres nuevo? Regístrate aquí
                    </button>
                </div>

                <p className="hint">Prueba: ADMIN01</p>
            </div>
        </div>
    );
}
