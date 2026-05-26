const axios = require('axios');
const https = require('https');

const API_URL = process.env.UNIVERSITY_API_URL;
const API_USER = process.env.UNIVERSITY_API_USER;
const API_KEY = process.env.UNIVERSITY_API_KEY;

// Configurar axios para usar Basic Auth y omitir errores de SSL (certificado expirado)
const apiClient = axios.create({
    baseURL: API_URL,
    auth: {
        username: API_USER,
        password: API_KEY
    },
    headers: {
        'Content-Type': 'application/json'
    },
    // NOTA: Si el certificado de la API universitaria está vencido o es auto-firmado,
    // coordinar con el proveedor para renovarlo. En producción debe ser true.
    httpsAgent: new https.Agent({ rejectUnauthorized: process.env.NODE_ENV === 'production' }),
    timeout: 10000
});

/**
 * Busca un estudiante en la API de la universidad por su CIP (o email/codigo).
 * @param {string} cip - Código del estudiante
 * @returns {Promise<Object|null>} - Datos del estudiante o null si no se encuentra
 */
async function getStudentByCip(cip) {
    try {
        console.log(`📡 Consultando API Universidad para CIP: ${cip}`);

        // La API espera { "email": "VALOR" }
        const response = await apiClient.post('', {
            email: cip
        });

        // La API devuelve { "valid": true, "message": "...", "email": "...", "fullName": "...", "carrera": "...", "facultad": "..." }
        const data = response.data;

        if (data.valid === true) {
            console.log('✅ Estudiante encontrado en API externa');
            return {
                cip: cip, // Usamos el CIP que buscamos
                fullName: data.fullName,
                career: data.carrera,
                isActive: true
            };
        }

        console.log('⚠️ API respondió valid: false o formato inesperado', data);
        return null;

    } catch (error) {
        if (error.response) {
            // El servidor respondió con un código de estado fuera del rango 2xx
            console.error('❌ Error API Universidad:', error.response.status, error.response.data);
            if (error.response.status === 404) return null;
        } else if (error.request) {
            // La petición fue hecha pero no se recibió respuesta
            console.error('❌ No hubo respuesta de API Universidad');
        } else {
            // Algo pasó al configurar la petición
            console.error('❌ Error configurando petición API:', error.message);
        }
        if (error.code === 'ECONNABORTED') {
            console.error('❌ Timeout alcanzado en API Universidad');
        }
        return null;
    }
}

module.exports = { getStudentByCip };
