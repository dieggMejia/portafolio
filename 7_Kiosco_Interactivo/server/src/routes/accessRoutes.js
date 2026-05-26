const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();
const COOLDOWN_MINUTES = parseInt(process.env.DUPLICATE_COOLDOWN_MINUTES) || 5;

// GET /api/access/areas - Obtener áreas disponibles
router.get('/areas', async (req, res) => {
    try {
        const areas = await prisma.area.findMany({
            where: { isActive: true },
            orderBy: { name: 'asc' }
        });

        // Agrupar por parentArea
        const grouped = {
            'Salas de Estudio': [],
            'Otras Áreas': []
        };

        areas.forEach(area => {
            if (area.parentArea === 'Salas de Estudio') {
                grouped['Salas de Estudio'].push(area);
            } else {
                grouped['Otras Áreas'].push(area);
            }
        });

        res.json({ areas, grouped });

    } catch (error) {
        console.error('Error obteniendo áreas:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// POST /api/access - Registrar ingreso
router.post('/', async (req, res) => {
    try {
        const { cip, areaId } = req.body;

        // Validar datos
        if (!cip || !areaId) {
            return res.status(400).json({
                error: 'Datos incompletos',
                message: 'Se requiere CIP y área'
            });
        }

        // Buscar estudiante en API externa
        const { getStudentByCip } = require('../services/universityApi');
        let studentData = await getStudentByCip(cip);

        if (!studentData) {
            return res.status(404).json({
                error: 'Estudiante no encontrado',
                message: 'El CIP ingresado no existe en el sistema universitario'
            });
        }

        // Verificar si está activo (aunque la API generalmente devuelve solo activos o valid:false)
        if (studentData.isActive === false) {
            return res.status(403).json({
                error: 'Estudiante inactivo',
                message: 'Este estudiante no está activo'
            });
        }

        // Verificar área
        const area = await prisma.area.findUnique({
            where: { id: parseInt(areaId) }
        });

        if (!area || !area.isActive) {
            return res.status(404).json({
                error: 'Área no válida',
                message: 'El área seleccionada no existe'
            });
        }

        // Verificar duplicado (cooldown)
        const cooldownTime = new Date();
        cooldownTime.setMinutes(cooldownTime.getMinutes() - COOLDOWN_MINUTES);

        // Usamos studentCip para verificar duplicados
        const recentAccess = await prisma.accessLog.findFirst({
            where: {
                studentCip: cip, // Campo directo
                entryTime: { gte: cooldownTime }
            },
            orderBy: { entryTime: 'desc' }
        });

        if (recentAccess) {
            const waitMinutes = COOLDOWN_MINUTES - Math.floor((Date.now() - recentAccess.entryTime.getTime()) / 60000);
            return res.status(429).json({
                error: 'Registro duplicado',
                message: `Ya registraste tu ingreso recientemente. Espera ${waitMinutes} minuto(s) para volver a registrar.`
            });
        }

        // Crear registro de acceso guardando datos planos
        const accessLog = await prisma.accessLog.create({
            data: {
                studentCip: studentData.cip,
                studentName: studentData.fullName,
                career: studentData.career,
                areaId: area.id
            },
            include: {
                area: { select: { name: true } }
            }
        });

        res.status(201).json({
            success: true,
            message: '¡Ingreso registrado exitosamente!',
            data: {
                studentName: accessLog.studentName,
                career: accessLog.career,
                area: accessLog.area.name,
                entryTime: accessLog.entryTime
            }
        });

    } catch (error) {
        console.error('Error registrando acceso:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET /api/access/today - Registros de hoy
router.get('/today', async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const logs = await prisma.accessLog.findMany({
            where: {
                entryTime: { gte: today }
            },
            include: {
                area: { select: { name: true } }
            },
            orderBy: { entryTime: 'desc' },
            take: 50
        });

        // Mapeamos para mantener compatibilidad si el frontend espera estructura anidada o enviamos plano
        // El frontend probablemente espera obj.student.fullName. 
        // Vamos a revisar el frontend o enviar plano.
        // Si KioskRegister usa api.getTodayLogs(), revisemos qué espera.
        // KioskRegister no usa getTodayLogs, AdminPanel sí.
        // El endpoint /today lo usa el AdminPanel o Home?
        // En src/services/api.js: getTodayLogs -> /access/today

        // Enviamos los datos planos. El frontend deberá adaptarse si espera anidado.
        // Pero para no romper, podemos simular la estructura si es necesario.
        // Revisando AdminRoutes anteriores, enviaban student: { fullName, ... }
        // Para compatibilidad rápida, podemos mapear la respuesta.

        const formattedLogs = logs.map(log => ({
            id: log.id,
            entryTime: log.entryTime,
            // Simulamos estructura student para que el frontend no rompa si espera log.student.fullName
            student: {
                cip: log.studentCip,
                fullName: log.studentName,
                career: log.career
            },
            area: log.area
        }));

        res.json(formattedLogs);

    } catch (error) {
        console.error('Error obteniendo registros:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

module.exports = router;
