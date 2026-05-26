const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const moment = require('moment');

async function seed() {
    console.log('🌱 Seeding reservations...');
    const today = moment().format('YYYY-MM-DD');
    const now = moment();
    
    const startTime = now.clone().subtract(10, 'minutes').format('HH:mm');
    const endTime = now.clone().add(1, 'hour').format('HH:mm');

    await prisma.reservation.deleteMany(); // Limpiar previas

    const reservations = [
        {
            cif: '2023010846',
            name: 'Adrián Pérez',
            email: 'adrian@uees.edu.sv',
            room: 'Sala de estudio 1',
            date: today,
            startTime: startTime,
            endTime: endTime,
            topic: 'Estudio de Algoritmos',
            status: 'confirmed'
        },
        {
            cif: '2022050012',
            name: 'Juan Pérez',
            email: 'juan@uees.edu.sv',
            room: 'Sala Cristiana',
            date: today,
            startTime: '08:00',
            endTime: '22:00',
            topic: 'Proyecto Final',
            status: 'confirmed'
        }
    ];

    for (const res of reservations) {
        await prisma.reservation.create({ data: res });
    }

    console.log('✅ Done!');
}

seed()
    .catch(e => console.error(e))
    .finally(async () => await prisma.$disconnect());
