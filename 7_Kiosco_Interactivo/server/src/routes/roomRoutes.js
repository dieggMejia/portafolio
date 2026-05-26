const express = require('express');
const router = express.Router();
const { getRoomAvailability } = require('../services/googleCalendarService');

/**
 * GET /api/rooms/availability
 * Retorna la disponibilidad en tiempo real de las salas de estudio.
 */
router.get('/availability', async (req, res) => {
    try {
        const rooms = await getRoomAvailability();
        res.json(rooms);
    } catch (error) {
        console.error('❌ [Rooms] Error al obtener disponibilidad:', error.message);
        // Seguridad: ante fallo externo, reportar estado desconocido en lugar de
        // asumir disponibilidad (fail-safe). El frontend debe manejar este estado.
        res.status(503).json({
            error: 'No se pudo verificar la disponibilidad de las salas. Intente de nuevo o consulte en recepción.',
            rooms: [
                { name: 'Sala de estudio Cristiana', status: 'DESCONOCIDO', available: false, message: 'Sin datos disponibles' },
                { name: 'Sala de estudio 1', status: 'DESCONOCIDO', available: false, message: 'Sin datos disponibles' },
                { name: 'Sala de estudio 2', status: 'DESCONOCIDO', available: false, message: 'Sin datos disponibles' },
                { name: 'Sala de estudio 3', status: 'DESCONOCIDO', available: false, message: 'Sin datos disponibles' },
            ]
        });
    }
});

module.exports = router;
