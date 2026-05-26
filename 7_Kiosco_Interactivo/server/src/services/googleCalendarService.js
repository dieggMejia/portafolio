const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const moment = require('moment');

// Mapeo de salas
const ROOMS = [
    'Sala de estudio Cristiana',
    'Sala de estudio 1',
    'Sala de estudio 2',
    'Sala de estudio 3'
];

/**
 * Calcula la disponibilidad de todas las salas usando ÚNICAMENTE la base de datos local.
 * @returns {Promise<Array>} Array con el estado de cada sala
 */
async function getRoomAvailability() {
    const now = moment();
    const todayStr = now.format('YYYY-MM-DD');
    const nowTimeStr = now.format('HH:mm');
    
    const results = [];

    try {
        // Obtener todas las reservas confirmadas o con check-in para hoy
        const activeReservations = await prisma.reservation.findMany({
            where: {
                date: todayStr,
                status: { in: ['confirmed', 'checked_in'] }
            }
        });

        for (const roomName of ROOMS) {
            // Buscar si hay una reserva ocurriendo AHORA para esta sala
            const currentRes = activeReservations.find(r => 
                r.room.toLowerCase().includes(roomName.toLowerCase().replace('Sala de estudio ', '')) &&
                nowTimeStr >= r.startTime && 
                nowTimeStr < r.endTime
            );

            if (currentRes) {
                results.push({
                    name: roomName,
                    status: 'OCUPADA',
                    available: false,
                    message: `Ocupada hasta las ${currentRes.endTime}`,
                    disponibleDesde: currentRes.endTime,
                    user: currentRes.name
                });
            } else {
                // Buscar si hay una reserva PRÓXIMA (en los siguientes 110 min)
                const nextRes = activeReservations
                    .filter(r => 
                        r.room.toLowerCase().includes(roomName.toLowerCase().replace('Sala de estudio ', '')) &&
                        r.startTime > nowTimeStr
                    )
                    .sort((a, b) => a.startTime.localeCompare(b.startTime))[0];

                if (nextRes) {
                    results.push({
                        name: roomName,
                        status: 'RESERVADA',
                        available: true,
                        message: `Disponible hasta las ${nextRes.startTime}`,
                        nextReservation: nextRes.startTime
                    });
                } else {
                    results.push({
                        name: roomName,
                        status: 'DISPONIBLE',
                        available: true,
                        message: 'Disponible'
                    });
                }
            }
        }

        return results;
    } catch (error) {
        console.error('❌ [Availability] Error al calcular disponibilidad:', error.message);
        return ROOMS.map(name => ({
            name,
            status: 'ERROR',
            available: false,
            message: 'Error al consultar disponibilidad'
        }));
    }
}

module.exports = { getRoomAvailability };
