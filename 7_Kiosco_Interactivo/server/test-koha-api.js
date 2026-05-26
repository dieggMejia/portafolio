const axios = require('axios');
const https = require('https');

const KOHA_BASE_URL = process.env.KOHA_BASE_URL || 'https://biblioteca.uees.edu.sv:801';
const KOHA_CLIENT_ID = process.env.KOHA_CLIENT_ID || 'koha_kiosko';
const KOHA_CLIENT_SECRET = process.env.KOHA_CLIENT_SECRET || 'K10sk0_2025';

const httpsAgent = new https.Agent({
    rejectUnauthorized: false
});

async function testItem() {
    try {
        console.log('Obteniendo Token...');
        const authResponse = await axios.post(`${KOHA_BASE_URL}/api/v1/oauth/token`,
            new URLSearchParams({
                grant_type: 'client_credentials',
                client_id: KOHA_CLIENT_ID,
                client_secret: KOHA_CLIENT_SECRET
            }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, httpsAgent }
        );
        const token = authResponse.data.access_token;
        console.log('Token obtenido.');

        const barcode = '14000008'; // Audífono 8 prestado

        console.log(`Buscando con barcode: ${barcode}`);
        // Endpoint común en Koha v1
        const response = await axios.get(
            `${KOHA_BASE_URL}/api/v1/items`,
            {
                params: { external_id: barcode }, // o q={"external_id":"14000008"}
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Accept': 'application/json'
                },
                httpsAgent
            }
        );

        console.log('Result (external_id):', JSON.stringify(response.data, null, 2));

        // Si eso falla o no da checkout, busquemos directamente en checkouts
        console.log('\nBuscando en checkouts directamente...');
        // Normalmente es GET /api/v1/checkouts o list checkouts
        // Pero intentemos otra query
        const qResponse = await axios.get(
            `${KOHA_BASE_URL}/api/v1/items?q={"external_id":"${barcode}"}`,
            {
                headers: { 'Authorization': `Bearer ${token}` },
                httpsAgent
            }
        );
        console.log('Result (q):', JSON.stringify(qResponse.data, null, 2));


    } catch (e) {
        console.log('Error:', e.message);
        if (e.response) {
            console.log('Data:', e.response.data);
        }
    }
}

testItem();
