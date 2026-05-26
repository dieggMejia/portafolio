const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
    console.log('🌱 Sembrando recursos del Kiosco...');

    const resources = [
        // SALAS (Mapeadas a los códigos de KioskPrestamo.jsx)
        { kohaItemnumber: '14000036', resourceType: 'SALA', displayName: 'Sala de estudio Cristiana', isAvailable: true },
        { kohaItemnumber: '14000033', resourceType: 'SALA', displayName: 'Sala de estudio 1', isAvailable: true },
        { kohaItemnumber: '14000034', resourceType: 'SALA', displayName: 'Sala de estudio 2', isAvailable: true },
        { kohaItemnumber: '14000035', resourceType: 'SALA', displayName: 'Sala de estudio 3', isAvailable: true },

        // AUDIFONOS
        { kohaItemnumber: '14000001', resourceType: 'AUDIFONOS', displayName: 'Audífono 1', isAvailable: true },
        { kohaItemnumber: '14000002', resourceType: 'AUDIFONOS', displayName: 'Audífono 2', isAvailable: true },
        { kohaItemnumber: '14000003', resourceType: 'AUDIFONOS', displayName: 'Audífono 3', isAvailable: true },

        // LAPICES
        { kohaItemnumber: '14000027', resourceType: 'LAPICES', displayName: 'Lápiz de pantalla 1', isAvailable: true },
        { kohaItemnumber: '14000028', resourceType: 'LAPICES', displayName: 'Lápiz de pantalla 2', isAvailable: true },
    ];

    for (const res of resources) {
        await prisma.kioskResource.upsert({
            where: { kohaItemnumber: res.kohaItemnumber },
            update: res,
            create: res
        });
    }

    console.log('✅ Recursos sembrados con éxito');
}

main()
    .catch(e => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
