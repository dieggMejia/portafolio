const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const AREAS = [
    { name: 'Sala de Estudio 1', parentArea: 'Salas de Estudio', capacity: 20 },
    { name: 'Sala de Estudio 2', parentArea: 'Salas de Estudio', capacity: 20 },
    { name: 'Sala de Estudio 3', parentArea: 'Salas de Estudio', capacity: 20 },
    { name: 'Sala Cristiana', parentArea: 'Salas de Estudio', capacity: 15 },
    { name: 'Mediateca', parentArea: null, capacity: 30 },
    { name: 'Hemeroteca', parentArea: null, capacity: 25 },
    { name: 'Centro de Computo', parentArea: null, capacity: 40 },
    { name: 'Sala Individual', parentArea: null, capacity: 10 }
];

async function main() {
    console.log('🌱 Iniciando seed...');

    // Limpiar base de datos
    await prisma.accessLog.deleteMany();
    await prisma.area.deleteMany();

    console.log('🗑️ Base de datos limpiada');

    // 1. Crear Áreas
    console.log('📍 Creando áreas...');
    for (const area of AREAS) {
        await prisma.area.create({ data: area });
    }

    console.log('✅ Seed completado exitosamente');
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
