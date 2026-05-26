/**
 * Test: Koha Integration using the actual kohaService.js
 * 
 * Este script verifica que la lógica de login, cookies y confirmación
 * automática de préstamos en kohaService.js funciona correctamente.
 */
require('dotenv').config();
const kohaService = require('./src/services/kohaService');

async function testKohaIntegration() {
    console.log('=== Test: kohaService.js Integration ===\n');

    const TEST_CIP = '063804780';
    const TEST_BARCODE = '14000028';

    try {
        console.log(`🚀 Iniciando checkout → CIF: ${TEST_CIP}, Barcode: ${TEST_BARCODE}...`);

        const result = await kohaService.checkoutItem(TEST_CIP, TEST_BARCODE);

        console.log('\n✨ RESULTADO FINAL ✨');
        console.log(JSON.stringify(result, null, 2));

        if (result.success) {
            console.log('\n✅ PRÉSTAMO REGISTRADO EXITOSAMENTE EN KOHA');
        } else {
            console.log('\n❌ EL PRÉSTAMO NO SE REGISTRÓ');
        }

    } catch (error) {
        console.error('\n❌ ERROR EN LA INTEGRACIÓN:');
        console.error(`   Mensaje: ${error.message}`);
        console.error(`   Status Koha: ${error.kohaStatus}`);
        console.error(`   Detalle Koha: ${error.kohaDetail}`);

        if (error.message.includes('intervención manual')) {
            console.log('\n⚠️ Nota: El préstamo requiere una acción del bibliotecario que no podemos automatizar.');
        }
    }
}

testKohaIntegration();
