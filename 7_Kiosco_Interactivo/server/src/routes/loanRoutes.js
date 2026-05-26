const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const { checkoutItem, checkinItem } = require('../services/kohaService');

const prisma = new PrismaClient();
const COOLDOWN_MINUTES = parseInt(process.env.DUPLICATE_COOLDOWN_MINUTES) || 5;

// GET /api/loans/stats - Estadísticas de préstamos del mes actual
router.get('/stats', async (req, res) => {
    try {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

        // Agrupar préstamos por itemType en el mes actual
        const grouped = await prisma.loan.groupBy({
            by: ['itemType'],
            where: {
                createdAt: { gte: startOfMonth }
            },
            _count: {
                id: true
            }
        });

        // Mapear los 3 tipos conocidos, asegurando que siempre aparezcan (count 0 si no hay datos)
        const knownTypes = ['Audífonos', 'Lápiz de pantalla', 'Salas de estudio'];
        const stats = knownTypes.map(type => {
            const found = grouped.find(g => g.itemType === type);
            return {
                itemType: type,
                count: found ? found._count.id : 0
            };
        });

        const totalLoans = stats.reduce((sum, s) => sum + s.count, 0);

        const monthName = now.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });

        res.json({
            month: monthName,
            stats,
            totalLoans
        });

    } catch (error) {
        console.error('Error obteniendo estadísticas de préstamos:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// POST /api/loans - Registrar préstamo de equipo
router.post('/', async (req, res) => {
    try {
        const { cip, itemType, inventoryCode } = req.body;

        // Validar datos
        if (!cip || !itemType) {
            return res.status(400).json({
                error: 'Datos incompletos',
                message: 'Se requiere CIF y tipo de artículo'
            });
        }

        // Buscar estudiante en API externa
        const { getStudentByCip } = require('../services/universityApi');
        let studentData = await getStudentByCip(cip);

        if (!studentData) {
            return res.status(404).json({
                error: 'Estudiante no encontrado',
                message: 'El CIF ingresado no existe en el sistema universitario'
            });
        }

        if (studentData.isActive === false) {
            return res.status(403).json({
                error: 'Estudiante inactivo',
                message: 'Este estudiante no está activo'
            });
        }

        // Verificar disponibilidad: si el inventoryCode ya está activo
        if (inventoryCode) {
            const activeLoan = await prisma.loan.findFirst({
                where: {
                    inventoryCode: inventoryCode,
                    status: 'ACTIVO'
                }
            });

            if (activeLoan) {
                return res.status(400).json({
                    error: 'Artículo no disponible',
                    message: 'El artículo seleccionado ya se encuentra en préstamo'
                });
            }
        }

        // Verificar duplicado: mismo estudiante + mismo item en el cooldown
        const cooldownTime = new Date();
        cooldownTime.setMinutes(cooldownTime.getMinutes() - COOLDOWN_MINUTES);

        const recentLoan = await prisma.loan.findFirst({
            where: {
                studentCip: cip,
                inventoryCode: inventoryCode || undefined,
                createdAt: { gte: cooldownTime }
            },
            orderBy: { createdAt: 'desc' }
        });

        if (recentLoan) {
            const waitMinutes = COOLDOWN_MINUTES - Math.floor((Date.now() - recentLoan.createdAt.getTime()) / 60000);
            return res.status(429).json({
                error: 'Préstamo duplicado',
                message: `Ya solicitaste este artículo recientemente. Espera ${waitMinutes} minuto(s).`
            });
        }

        // Calcular tiempo de retorno si es una sala (1 hora 50 minutos)
        let returnTime = null;
        if (itemType === 'Salas de estudio') {
            returnTime = new Date();
            returnTime.setMinutes(returnTime.getMinutes() + 110);
        }

        // Crear registro de préstamo en nuestra BD
        const loan = await prisma.loan.create({
            data: {
                studentCip: studentData.cip,
                studentName: studentData.fullName,
                career: studentData.career,
                itemType: itemType,
                inventoryCode: inventoryCode || null,
                returnTime: returnTime
            }
        });

        // ── Integración Koha: Checkout (no-bloqueante) ──
        let kohaWarning = null;
        if (inventoryCode) {
            try {
                await checkoutItem(cip, inventoryCode);
                console.log(`✅ Checkout en Koha sincronizado para préstamo #${loan.id}`);

                // ACTUALIZACIÓN DE ESTADO PRIORITARIO: Marcamos el recurso como bloqueado y con expiración
                if (itemType === 'Salas de estudio') {
                    await prisma.kioskResource.update({
                        where: { kohaItemnumber: inventoryCode },
                        data: {
                            isAvailable: false,
                            isBlocked: true,
                            loanExpiry: returnTime
                        }
                    });
                    console.log(`🔒 [Sala] Estado actualizado en kiosk_resources: OCUPADA + BLOQUEADA hasta ${returnTime}`);
                }
            } catch (kohaError) {
                // NO hacer rollback: el préstamo local se mantiene
                console.warn(`⚠️ Koha checkout falló para préstamo #${loan.id}: ${kohaError.message}`);
                kohaWarning = `Préstamo registrado localmente. Sincronización con Koha pendiente: ${kohaError.message}`;
            }
        }

        res.status(201).json({
            success: true,
            message: 'Préstamo registrado correctamente',
            data: {
                id: loan.id,
                studentName: loan.studentName,
                career: loan.career,
                itemType: loan.itemType,
                inventoryCode: loan.inventoryCode,
                status: loan.status,
                createdAt: loan.createdAt
            },
            ...(kohaWarning && { warning: kohaWarning })
        });

    } catch (error) {
        console.error('Error registrando préstamo:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET /api/loans/active - Préstamos activos
router.get('/active', async (req, res) => {
    try {
        const activeLoans = await prisma.loan.findMany({
            where: { status: 'ACTIVO' },
            orderBy: { createdAt: 'desc' }
        });

        res.json(activeLoans);

    } catch (error) {
        console.error('Error obteniendo préstamos activos:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// GET /api/loans/busy-items - Códigos de inventario en uso
router.get('/busy-items', async (req, res) => {
    try {
        const activeLoans = await prisma.loan.findMany({
            where: { status: 'ACTIVO', inventoryCode: { not: null } },
            select: { inventoryCode: true }
        });

        const busyCodes = activeLoans.map(l => l.inventoryCode);
        res.json(busyCodes);

    } catch (error) {
        console.error('Error obteniendo items ocupados:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// PATCH /api/loans/:id/return - Marcar préstamo como devuelto
router.patch('/:id/return', async (req, res) => {
    try {
        const { id } = req.params;

        const loan = await prisma.loan.findUnique({
            where: { id: parseInt(id) }
        });

        if (!loan) {
            return res.status(404).json({
                error: 'Préstamo no encontrado',
                message: 'No se encontró el préstamo con ese ID'
            });
        }

        if (loan.status === 'DEVUELTO') {
            return res.status(400).json({
                error: 'Ya devuelto',
                message: 'Este préstamo ya fue marcado como devuelto'
            });
        }

        const updated = await prisma.loan.update({
            where: { id: parseInt(id) },
            data: {
                status: 'DEVUELTO',
                returnTime: new Date()
            }
        });

        // ── Integración Koha: Checkin ──
        let kohaWarning = null;
        if (loan.inventoryCode) {
            const kohaResult = await checkinItem(loan.inventoryCode);
            if (kohaResult?.kohaError) {
                console.warn(`⚠️ Koha checkin falló para item ${loan.inventoryCode}, pero devolución local OK`);
                kohaWarning = 'Devolución registrada localmente, pero no se pudo sincronizar con Koha';
            } else {
                console.log(`✅ Checkin en Koha sincronizado para préstamo #${id}`);
            }
        }

        res.json({
            success: true,
            message: 'Equipo marcado como devuelto',
            data: updated,
            ...(kohaWarning && { warning: kohaWarning })
        });

    } catch (error) {
        console.error('Error devolviendo préstamo:', error);
        res.status(500).json({ error: 'Error interno del servidor' });
    }
});

// POST /api/loans/checkin-barcode - Auto-Devolución desde el Kiosco
router.post('/checkin-barcode', async (req, res) => {
    try {
        const { barcode } = req.body;
        if (!barcode) {
            return res.status(400).json({ error: 'El código de barras es requerido.' });
        }

        console.log(`📦 [Devolución Kiosco] Procesando barcode: ${barcode}`);

        const { getItemAvailability, checkinItemRest } = require('../services/kohaService');
        const { broadcast } = require('./syncRoutes');

        // 1. Buscar recurso local y préstamos activos
        const resource = await prisma.kioskResource.findFirst({
            where: { kohaItemnumber: barcode }
        });
        const localActiveLoans = await prisma.loan.count({
            where: { inventoryCode: barcode, status: 'ACTIVO' }
        });

        // 3. Ejecutar checkin en Koha siempre (sin confiar en getItemAvailability previo)
        console.log(`🔄 [Devolución Kiosco] Ejecutando checkin en Koha forzado...`);
        const kohaResult = await checkinItemRest(barcode);
        let kohaCheckinOk = kohaResult?.success || !kohaResult?.kohaError;

        // 4. Limpiar estado local (siempre, si hay algo pendiente)
        let localCleaned = false;
        if (resource && (!resource.isAvailable || localActiveLoans > 0)) {
            await prisma.kioskResource.update({
                where: { id: resource.id },
                data: { isAvailable: true, isBlocked: false, loanExpiry: null }
            });
            await prisma.loan.updateMany({
                where: { inventoryCode: barcode, status: 'ACTIVO' },
                data: { status: 'DEVUELTO_KIOSCO', returnTime: new Date() }
            });

            const updated = await prisma.kioskResource.findFirst({ where: { id: resource.id } });
            broadcast({ type: 'RESOURCE_AVAILABLE', resource: updated });

            localCleaned = true;
            console.log(`✅ [Devolución Kiosco] ${resource.displayName} liberada localmente.`);
        }

        // 5. Determinar respuesta
        if (kohaCheckinOk || localCleaned) {
            const name = resource?.displayName || barcode;
            return res.json({
                success: true,
                message: `${name} devuelta exitosamente.`,
                resourceName: name
            });
        }

        // Nada que devolver: ni en Koha ni localmente
        return res.status(400).json({
            error: 'Este ítem ya se encuentra disponible o el código es incorrecto.'
        });

    } catch (error) {
        console.error('❌ [Devolución Kiosco] Error:', error);
        res.status(500).json({ error: 'Error interno al procesar la devolución.' });
    }
});

module.exports = router;
