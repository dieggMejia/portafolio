const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const moment = require('moment');

/**
 * GET /api/reservations/check
 * Verifica si hay una reserva activa para un CIF hoy.
 */
router.get('/check', async (req, res) => {
    const { cif } = req.query;
    if (!cif) return res.status(400).json({ error: 'CIF es requerido' });

    const today = moment().format('YYYY-MM-DD');
    const nowTime = moment().format('HH:mm');

    try {
        const reservation = await prisma.reservation.findFirst({
            where: {
                cif: cif,
                date: today,
                status: 'confirmed',
                endTime: { gt: nowTime }
            },
            orderBy: {
                startTime: 'asc'
            }
        });

        if (reservation) {
            res.json({ found: true, reservation });
        } else {
            res.json({ found: false });
        }
    } catch (error) {
        console.error('❌ [Reservations] Error al verificar reserva:', error.message);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

/**
 * POST /api/reservations/check-in
 * Marca una reserva como "checked_in".
 */
router.post('/check-in', async (req, res) => {
    const { id } = req.body;
    try {
        await prisma.reservation.update({
            where: { id: parseInt(id) },
            data: { status: 'checked_in' }
        });
        res.json({ success: true, message: 'Check-in exitoso' });
    } catch (error) {
        res.status(500).json({ error: 'Error al procesar check-in' });
    }
});

/**
 * POST /api/reservations/
 * Crea una nueva reserva.
 */
router.post('/', async (req, res) => {
    const { room, date, startTime, endTime, cif, name, email, topic, facultad } = req.body;
    try {
        const newRes = await prisma.reservation.create({
            data: {
                room,
                date,
                startTime,
                endTime,
                cif,
                name,
                email,
                topic: topic || '',
                facultad: facultad || '',
                status: 'confirmed'
            }
        });
        res.status(201).json(newRes);
    } catch (error) {
        console.error('❌ [Reservations] Error al crear reserva:', error.message);
        res.status(500).json({ error: 'Error al crear reserva' });
    }
});

module.exports = router;
