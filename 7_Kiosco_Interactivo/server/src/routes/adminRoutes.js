const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

/**
 * Valida y parsea una fecha en formato ISO (YYYY-MM-DD).
 * Retorna un objeto Date válido o null si el valor es inválido.
 */
function parseDate(value) {
    if (!value) return null;
    const d = new Date(value);
    return isNaN(d.getTime()) ? null : d;
}

/**
 * Valida un límite numérico entero, entre 1 y maxAllowed.
 */
function parseLimit(value, defaultVal = 100, maxAllowed = 1000) {
    const n = parseInt(value, 10);
    if (isNaN(n) || n < 1) return defaultVal;
    return Math.min(n, maxAllowed);
}

/**
 * Construye un filtro de fechas validado a partir de los parámetros from/to.
 * Si alguna fecha es inválida, retorna null para ese límite (se ignora).
 */
function buildDateFilter(from, to) {
    const filter = {};
    const fromDate = parseDate(from);
    const toDate = parseDate(to);
    if (fromDate) filter.gte = fromDate;
    if (toDate) filter.lte = toDate;
    return filter;
}

// GET /api/admin/stats - Estadísticas generales
router.get('/stats', async (req, res) => {
    try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);

        const monthAgo = new Date();
        monthAgo.setMonth(monthAgo.getMonth() - 1);

        const [todayVisits, weekVisits, monthVisits] = await Promise.all([
            prisma.accessLog.count({ where: { entryTime: { gte: today } } }),
            prisma.accessLog.count({ where: { entryTime: { gte: weekAgo } } }),
            prisma.accessLog.count({ where: { entryTime: { gte: monthAgo } } })
        ]);

        res.json({
            students: { total: 0, active: 0 },
            visits: { today: todayVisits, week: weekVisits, month: monthVisits }
        });

    } catch (error) {
        console.error('Error obteniendo estadísticas:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET /api/admin/reports/by-area - Reporte por área
router.get('/reports/by-area', async (req, res) => {
    try {
        const { from, to } = req.query;
        const dateFilter = buildDateFilter(from, to);

        const whereClause = Object.keys(dateFilter).length > 0
            ? { entryTime: dateFilter }
            : {};

        const areas = await prisma.area.findMany({
            include: {
                _count: {
                    select: { accessLogs: { where: whereClause } }
                }
            }
        });

        const report = areas.map(area => ({
            id: area.id,
            name: area.name,
            parentArea: area.parentArea,
            visits: area._count.accessLogs
        })).sort((a, b) => b.visits - a.visits);

        res.json(report);

    } catch (error) {
        console.error('Error generando reporte por área:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET /api/admin/reports/by-career - Reporte por carrera
router.get('/reports/by-career', async (req, res) => {
    try {
        const { from, to } = req.query;
        const dateFilter = buildDateFilter(from, to);

        const accessLogs = await prisma.accessLog.findMany({
            where: Object.keys(dateFilter).length > 0 ? { entryTime: dateFilter } : {},
            select: { career: true }
        });

        const careerCounts = {};
        accessLogs.forEach(log => {
            const career = log.career;
            careerCounts[career] = (careerCounts[career] || 0) + 1;
        });

        const report = Object.entries(careerCounts)
            .map(([career, visits]) => ({ career, visits }))
            .sort((a, b) => b.visits - a.visits);

        res.json(report);

    } catch (error) {
        console.error('Error generando reporte por carrera:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET /api/admin/reports/by-date - Reporte por fecha
router.get('/reports/by-date', async (req, res) => {
    try {
        const { from, to } = req.query;
        const dateFilter = buildDateFilter(from, to);

        const logs = await prisma.accessLog.findMany({
            where: Object.keys(dateFilter).length > 0 ? { entryTime: dateFilter } : {},
            select: { entryTime: true },
            orderBy: { entryTime: 'asc' }
        });

        const dateCounts = {};
        logs.forEach(log => {
            const date = log.entryTime.toISOString().split('T')[0];
            dateCounts[date] = (dateCounts[date] || 0) + 1;
        });

        const report = Object.entries(dateCounts)
            .map(([date, visits]) => ({ date, visits }));

        res.json(report);

    } catch (error) {
        console.error('Error generando reporte por fecha:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET /api/admin/reports/recent - Últimos registros
router.get('/reports/recent', async (req, res) => {
    try {
        const { limit } = req.query;
        const safeLimit = parseLimit(limit, 100, 1000);

        const logs = await prisma.accessLog.findMany({
            include: {
                area: { select: { name: true } }
            },
            orderBy: { entryTime: 'desc' },
            take: safeLimit
        });

        res.json(logs);

    } catch (error) {
        console.error('Error obteniendo registros recientes:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET /api/admin/export - Exportar a CSV
router.get('/export', async (req, res) => {
    try {
        const { from, to } = req.query;
        const dateFilter = buildDateFilter(from, to);

        const logs = await prisma.accessLog.findMany({
            where: Object.keys(dateFilter).length > 0 ? { entryTime: dateFilter } : {},
            include: {
                area: { select: { name: true } }
            },
            orderBy: { entryTime: 'desc' }
        });

        const headers = ['Fecha,Hora,CIP,Nombre,Carrera,Área'];
        const rows = logs.map(log => {
            const date = log.entryTime.toISOString().split('T')[0];
            const time = log.entryTime.toTimeString().split(' ')[0];
            return `${date},${time},${log.studentCip},"${log.studentName}","${log.career}","${log.area.name}"`;
        });

        const csv = [...headers, ...rows].join('\n');

        res.setHeader('Content-Type', 'text/csv; charset=utf-8');
        res.setHeader('Content-Disposition', 'attachment; filename=registros_biblioteca.csv');
        res.send('\uFEFF' + csv); // BOM para Excel

    } catch (error) {
        console.error('Error exportando datos:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

module.exports = router;
