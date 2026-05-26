require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const { checkinItemRest } = require('./src/services/kohaService');

const prisma = new PrismaClient();

async function resetAll() {
    console.log('🚀 Iniciando reset total de recursos...');

    try {
        // 1. Obtener todos los recursos del kiosco
        const resources = await prisma.kioskResource.findMany();
        console.log(`📋 Encontrados ${resources.length} recursos para procesar.`);

        for (const res of resources) {
            console.log(`🔄 Procesando: ${res.displayName} (${res.kohaItemnumber})...`);

            // Intentar checkin en Koha
            try {
                const kohaResult = await checkinItemRest(res.kohaItemnumber);
                console.log(`   ✅ Koha: ${kohaResult.message || 'Checkin OK'}`);
            } catch (err) {
                console.warn(`   ⚠️ Error en Koha para ${res.kohaItemnumber}:`, err.message);
            }

            // Actualizar estado local
            await prisma.kioskResource.update({
                where: { id: res.id },
                data: {
                    isAvailable: true,
                    isBlocked: false,
                    loanExpiry: null
                }
            });
        }

        // 2. Marcar todos los préstamos activos como devueltos manualmente
        const updatedLoans = await prisma.loan.updateMany({
            where: { status: 'ACTIVO' },
            data: {
                status: 'DEVUELTO_RESET',
                returnTime: new Date()
            }
        });

        console.log(`✅ ${updatedLoans.count} préstamos activos marcados como devueltos.`);
        console.log('✨ Reset completado exitosamente.');

    } catch (error) {
        console.error('❌ Error fatal durante el reset:', error);
    } finally {
        await prisma.$disconnect();
    }
}

resetAll();
