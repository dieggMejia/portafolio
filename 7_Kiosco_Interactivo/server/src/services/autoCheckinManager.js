const { PrismaClient } = require('@prisma/client');
const kohaService = require('./kohaService');
const { broadcast } = require('../routes/syncRoutes');

const prisma = new PrismaClient();

/**
 * AutoCheckinManager (v2 - Prioridad Koha)
 * Revisa periódicamente las salas bloqueadas.
 * 1. Si Koha ya la liberó manualmente -> Desbloquear inmediatamente.
 * 2. Si el tiempo expiró -> Ejecutar auto-checkin.
 */
class AutoCheckinManager {
    constructor() {
        this.interval = null;
        this.checkFrequency = 30 * 1000; // Revisar cada 30 segundos para mayor proactividad
    }

    start() {
        console.log('🕒 [Auto-Checkin] Iniciando gestor (Prioridad manual Koha)...');
        this.interval = setInterval(() => this.processResources(), this.checkFrequency);
        this.processResources();
    }

    stop() {
        if (this.interval) clearInterval(this.interval);
    }

    async processResources() {
        try {
            const now = new Date();

            // 1. Obtener TODOS los recursos configurados en el Kiosco
            const allResources = await prisma.kioskResource.findMany();

            for (const resource of allResources) {
                try {
                    // CONSULTA PRIORITARIA (Single Source of Truth): ¿Cuál es el estado REAL en Koha?
                    const isAvailableInKoha = await kohaService.getItemAvailability(resource.kohaItemnumber);

                    // CASO A: Koha dice DISPONIBLE pero localmente está OCUPADO -> LIBERAR
                    if (isAvailableInKoha && !resource.isAvailable) {
                        console.log(`🔓 [SOT] Koha liberó el recurso: ${resource.displayName}. Sincronizando kiosco...`);
                        await this.liberateResource(resource, 'DEVUELTO_MANUAL');
                        continue;
                    }

                    // CASO B: Koha dice OCUPADO pero localmente está DISPONIBLE -> BLOQUEAR (Sincronización Bidireccional)
                    if (!isAvailableInKoha && resource.isAvailable) {
                        console.log(`🔒 [SOT] Koha indica préstamo externo para: ${resource.displayName}. Bloqueando kiosco...`);
                        await this.blockResourceExternally(resource);
                        continue;
                    }

                    // CASO C: SALAS - Timer de expiración (solo si Koha confirma que sigue prestada)
                    if (!isAvailableInKoha && resource.resourceType === 'SALA' && resource.loanExpiry && resource.loanExpiry <= now) {
                        console.log(`⏰ [Auto-Checkin] Tiempo expirado para sala: ${resource.displayName}. Ejecutando checkin automático...`);
                        const kohaResult = await kohaService.checkinItemRest(resource.kohaItemnumber);
                        if (kohaResult?.success || !kohaResult?.kohaError) {
                            await this.liberateResource(resource, 'DEVUELTO_AUTO');
                        } else {
                            console.warn(`⚠️ [Auto-Checkin] Falló checkin de sala ${resource.kohaItemnumber}. Se reintentará.`);
                        }
                    }

                } catch (resError) {
                    console.error(`❌ [SOT] Error sincronizando recurso ${resource.displayName}:`, resError.message);
                }
            }

            // 2. LIMPIEZA PROACTIVA (Por usuario)
            await this.proactiveUserCleanup();

        } catch (error) {
            console.error('❌ [Auto-Checkin] Error crítico en proceso de sincronización:', error);
        }
    }

    /**
     * Bloquea un recurso cuando se detecta un préstamo externo en Koha.
     */
    async blockResourceExternally(resource) {
        try {
            const updated = await prisma.kioskResource.update({
                where: { id: resource.id },
                data: {
                    isAvailable: false,
                    isBlocked: true, // Marcamos como bloqueo externo/manual
                    loanExpiry: null // No tenemos timer para préstamos de staff
                }
            });

            // Notificar al frontend
            broadcast({
                type: 'RESOURCE_AVAILABLE', // Usamos el mismo canal pero con isAvailable: false
                resource: updated
            });

            console.log(`🚫 [SOT] ${updated.displayName} bloqueado exitosamente tras detectar préstamo en Koha.`);
        } catch (error) {
            console.error(`❌ [SOT] Error al bloquear recurso externo ${resource.displayName}:`, error);
        }
    }

    /**
     * Identifica usuarios con préstamos activos localmente y los libera si Koha dice que tienen 0.
     */
    async proactiveUserCleanup() {
        try {
            const activeLoans = await prisma.loan.findMany({
                where: { status: 'ACTIVO' },
                select: { studentCip: true },
                distinct: ['studentCip']
            });

            for (const { studentCip } of activeLoans) {
                if (!studentCip) continue;
                const kohaLoanCount = await kohaService.getUserLoanCount(studentCip);

                if (kohaLoanCount === 0) {
                    console.log(`🧹 [Auto-Checkin] Limpieza usuario ${studentCip} (0 préstamos en Koha)`);
                    const userResources = await prisma.loan.findMany({
                        where: { studentCip, status: 'ACTIVO' },
                        select: { inventoryCode: true }
                    });

                    for (const loan of userResources) {
                        const resource = await prisma.kioskResource.findFirst({
                            where: { kohaItemnumber: loan.inventoryCode }
                        });
                        if (resource) await this.liberateResource(resource, 'DEVUELTO_MANUAL');
                    }
                }
            }
        } catch (error) {
            console.error('❌ [Auto-Checkin] Error en limpieza proactiva:', error);
        }
    }

    /**
     * Acción de Limpieza y Notificación (Reset Total)
     */
    async liberateResource(resource, status) {
        try {
            const updated = await prisma.kioskResource.update({
                where: { id: resource.id },
                data: {
                    isAvailable: true,
                    isBlocked: false,
                    loanExpiry: null
                }
            });

            await prisma.loan.updateMany({
                where: {
                    inventoryCode: resource.kohaItemnumber,
                    status: 'ACTIVO'
                },
                data: {
                    status: status,
                    returnTime: new Date()
                }
            });

            console.log(`✨ [SOT] ${updated.displayName} liberada y sincronizada.`);

            // Notificar al frontend
            broadcast({
                type: 'RESOURCE_AVAILABLE',
                resource: updated
            });

        } catch (error) {
            console.error(`❌ [SOT] Error liberando recurso ${resource.displayName}:`, error);
        }
    }
}

module.exports = new AutoCheckinManager();
