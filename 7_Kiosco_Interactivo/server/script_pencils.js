const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function add() {
    try {
        const items = ['14000029', '14000030', '14000031'];
        let added = 0;

        for (let i = 0; i < items.length; i++) {
            const code = items[i];
            const displayName = `Lápiz ${i + 3}`;
            console.log(`Checking ${code}...`);

            const exists = await prisma.kioskResource.findFirst({
                where: { kohaItemnumber: code }
            });

            if (!exists) {
                console.log(`Adding ${displayName}...`);
                await prisma.kioskResource.create({
                    data: {
                        displayName: displayName,
                        kohaItemnumber: code,
                        resourceType: 'LAPIZ',
                        isAvailable: true
                    }
                });
                added++;
            } else {
                console.log(`Already exists: ${exists.displayName}, updating name...`);
                await prisma.kioskResource.update({
                    where: { id: exists.id },
                    data: { displayName: displayName }
                });
            }
        }
        console.log('Added:', added);
    } catch (e) {
        console.error('Error inserting:', e);
    } finally {
        await prisma.$disconnect();
    }
}
add();
