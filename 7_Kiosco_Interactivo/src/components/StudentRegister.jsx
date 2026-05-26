import React, { useState } from 'react';
import { db } from '../services/database';
import { useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';

export default function StudentRegister() {
    const [formData, setFormData] = useState({
        name: '',
        career: '',
        cif: '',
        faculty: '',
        sex: 'Hombre'
    });
    const navigate = useNavigate();
    const [error, setError] = useState('');

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        try {
            // SEGURIDAD: Limpiamos los datos antes de enviarlos para evitar el error 'toUpperCase'
            const secureData = {
                name: (formData.name || "").trim(),
                career: (formData.career || "").trim(),
                cif: (formData.cif || "").trim(),
                faculty: (formData.faculty || "").trim(),
                sex: formData.sex || "Hombre"
            };

            db.registerStudent(secureData);
            navigate('/student');
        } catch (err) {
            console.error("Error al registrar:", err);
            setError("Error al procesar el registro. Asegúrate de llenar todos los campos.");
        }
    };

    return (
        <div className="login-container">
            <div className="login-card" style={{ maxWidth: '500px' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem', color: '#ec4899' }}>
                    <UserPlus size={40} />
                </div>
                <h2>Registro de Estudiante</h2>
                <p style={{ textAlign: 'center', color: '#64748b', marginBottom: '2rem' }}>
                    Ingresa tus datos para acceder al sistema de salas.
                </p>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>CIF (Identificación)</label>
                        <input name="cif" value={formData.cif} onChange={handleChange} required placeholder="Ej: 20230150" />
                    </div>

                    <div className="form-group">
                        <label>Nombre Completo</label>
                        <input name="name" value={formData.name} onChange={handleChange} required placeholder="Ej: Juan Pérez" />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="form-group">
                            <label>Facultad</label>
                            <input name="faculty" value={formData.faculty} onChange={handleChange} required placeholder="Ej: Ingeniería" />
                        </div>
                        <div className="form-group">
                            <label>Carrera</label>
                            <input name="career" value={formData.career} onChange={handleChange} required placeholder="Ej: Sistemas" />
                        </div>
                    </div>

                    <div className="form-group">
                        <label>Sexo</label>
                        <select
                            name="sex"
                            value={formData.sex}
                            onChange={handleChange}
                            style={{
                                width: '100%',
                                padding: '1rem',
                                border: '2px solid #e2e8f0',
                                borderRadius: '12px',
                                background: 'rgba(255,255,255,0.9)',
                                fontFamily: 'inherit'
                            }}
                        >
                            <option value="Hombre">Hombre</option>
                            <option value="Mujer">Mujer</option>
                        </select>
                    </div>

                    {error && <p className="error-message" style={{ color: 'red', textAlign: 'center', marginBottom: '1rem' }}>{error}</p>}

                    <button type="submit" className="btn-primary">Registrar y Acceder</button>
                </form>
                <p className="hint" style={{ cursor: 'pointer', textAlign: 'center', marginTop: '1rem' }} onClick={() => navigate('/')}>
                    ¿Ya tienes cuenta? Ingresa con CIF
                </p>
            </div>
        </div>
    );
}