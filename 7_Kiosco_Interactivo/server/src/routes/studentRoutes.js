const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');

const prisma = new PrismaClient();

// GET /api/students/:cip - Buscar estudiante por CIP
router.get('/:cip', async (req, res) => {
    try {
        const { cip } = req.params;

        // Buscar estudiante en API externa
        const { getStudentByCip } = require('../services/universityApi');
        const student = await getStudentByCip(cip);

        if (!student) {
            return res.status(404).json({
                error: 'Estudiante no encontrado',
                message: 'El CIP ingresado no existe en el sistema universitario'
            });
        }

        if (!student.isActive) {
            return res.status(403).json({
                error: 'Estudiante inactivo',
                message: 'Este estudiante no está activo en el sistema'
            });
        }

        res.json({
            cip: student.cip,
            fullName: student.fullName,
            career: student.career
        });

    } catch (error) {
        console.error('Error buscando estudiante:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET /api/students - Buscar estudiantes (autocompletado) - DESHABILITADO
router.get('/', async (req, res) => {
    // Como ya no tenemos BD local y la API externa no soporta búsqueda parcial por nombre
    // devolvemos un array vacío para que el frontend no rompa, pero no sugerirá nada.
    return res.json([]);
});

module.exports = router;
