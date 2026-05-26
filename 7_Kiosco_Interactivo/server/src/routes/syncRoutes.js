const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const kohaService = require('../services/kohaService');

const prisma = new PrismaClient();

// Lista de clientes conectados a SSE
let clients = [];

/**
 * Middleware de autenticación para el webhook de Koha.
 * Valida el token secreto enviado en el header X-Webhook-Token.
 */
function verifyWebhookToken(req, res, next) {
    const WEBHOOK_SECRET = process.env.KOHA_WEBHOOK_SECRET;
    if (!WEBHOOK_SECRET) {
        console.error('❌ [Webhook] KOHA_WEBHOOK_SECRET no está definido en variables de entorno');
        return res.status(500).json({ error: 'Configuración de seguridad incompleta en el servidor' });
    }
    const token = req.headers['x-webhook-token'];
    if (!token || token !== WEBHOOK_SECRET) {
        console.warn('⚠️ [Webhook] Token inválido o ausente en solicitud entrante');
        return res.status(401).json({ error: 'No autorizado: token inválido o ausente' });
    }
    next();
}

/**
 * GET /api/sync/force
 * Realiza una verificación forzada comparando la base local con Koha.
 */
router.get('/force', async (req, res) => {
    try {
        console.log('🔄 [Sync] Iniciando sincronización forzada con Koha...');
        const resources = await prisma.kioskResource.findMany();
        const results = [];

        for (const resource of resources) {
            // Solo verificamos items que están marcados como ocupados localmente
            // para evitar carga excesiva, o podemos verificar todos si el usuario prefiere "limpiar bloqueos falsos".
            // El usuario dijo: "Si un ítem no tiene un issue_id activo en Koha, su estado debe pasar a DISPONIBLE".

            const isAvailableInKoha = await kohaService.getItemAvailability(resource.kohaItemnumber);

            // Si el estado local es diferente al de Koha, actualizamos
            if (resource.isAvailable !== isAvailableInKoha) {
                const updated = await prisma.kioskResource.update({
                    where: { id: resource.id },
                    data: { isAvailable: isAvailableInKoha }
                });

                console.log(`✨ [Sync Force] ${updated.displayName} actualizado: ${isAvailableInKoha ? 'DISPONIBLE' : 'OCUPADO'}`);

                // Notificar cambio
                broadcast({
                    type: 'RESOURCE_AVAILABLE', // Usamos el mismo tipo para simplificar el front
                    resource: updated
                });

                results.push({ id: resource.id, name: resource.displayName, status: isAvailableInKoha });
            }
        }

        res.json({
            success: true,
            message: `Sincronización finalizada. ${results.length} ítems corregidos.`,
            corrections: results
        });

    } catch (error) {
        console.error('❌ [Sync Force] Error:', error);
        res.status(500).json({ error: 'Error en sincronización forzada' });
    }
});

/**
 * GET /api/sync/events
 * Endpoint para Server-Sent Events (SSE).
 */
router.get('/events', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();

    const clientId = Date.now();
    const newClient = { id: clientId, res };
    clients.push(newClient);

    console.log(`📡 [SSE] Cliente conectado: ${clientId} (Total: ${clients.length})`);

    // Mantener la conexión viva con un ping cada 30s
    const keepAlive = setInterval(() => {
        res.write(': keepalive\n\n');
    }, 30000);

    req.on('close', () => {
        clearInterval(keepAlive);
        clients = clients.filter(c => c.id !== clientId);
        console.log(`📡 [SSE] Cliente desconectado: ${clientId} (Restantes: ${clients.length})`);
    });
});

/**
 * Función para notificar a todos los clientes SSE
 */
function broadcast(data) {
    clients.forEach(client => {
        client.res.write(`data: ${JSON.stringify(data)}\n\n`);
    });
}

/**
 * POST /api/sync/koha-webhook
 * Recibe señales de devolución de Koha.
 * Se espera: { "itemnumber": "12345" } o { "barcode": "12345" }
 */
router.post('/koha-webhook', verifyWebhookToken, async (req, res) => {
    try {
        const { itemnumber, barcode } = req.body;

        if (!itemnumber && !barcode) {
            return res.status(400).json({ error: 'Faltan datos de identificación (itemnumber o barcode)' });
        }

        console.log(`🔄 [Sync] Recibida señal de devolución para item: ${itemnumber || barcode}`);

        // Buscar el recurso en nuestra tabla local
        const resource = await prisma.kioskResource.findFirst({
            where: {
                OR: [
                    { kohaItemnumber: (itemnumber || '').toString() },
                    { kohaItemnumber: (barcode || '').toString() }
                ]
            }
        });

        if (resource) {
            // Marcar como disponible
            const updated = await prisma.kioskResource.update({
                where: { id: resource.id },
                data: { isAvailable: true }
            });

            console.log(`✅ [Sync] Recurso '${updated.displayName}' marcado como DISPONIBLE`);

            // Notificar al frontend vía SSE
            broadcast({
                type: 'RESOURCE_AVAILABLE',
                resource: updated
            });

            return res.json({ success: true, message: `Recurso ${updated.displayName} actualizado`, resource: updated });
        }

        console.log(`⚠️ [Sync] No se encontró recurso local para item: ${itemnumber || barcode}`);
        res.status(404).json({ error: 'Recurso no encontrado en el kiosco' });

    } catch (error) {
        console.error('❌ [Sync] Error en webhook:', error);
        res.status(500).json({ error: 'Error interno en sincronización' });
    }
});

/**
 * GET /api/sync/resources
 * Obtener todos los recursos del kiosco con su estado actual.
 */
router.get('/resources', async (req, res) => {
    try {
        const resources = await prisma.kioskResource.findMany({
            orderBy: { displayName: 'asc' }
        });
        res.json(resources);
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener recursos' });
    }
});

// Exportar la función de broadcast para que otros servicios (como el auto-checkin) puedan usarla
module.exports = { router, broadcast };
