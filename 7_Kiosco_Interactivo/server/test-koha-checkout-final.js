const axios = require('axios');
const https = require('https');
require('dotenv').config();

const KOHA_API_URL = process.env.KOHA_API_URL;
const KOHA_CLIENT_ID = process.env.KOHA_CLIENT_ID;
const KOHA_CLIENT_SECRET = process.env.KOHA_CLIENT_SECRET;

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function attemptCheckout() {
    try {
        const authResponse = await axios.post(`${KOHA_API_URL}/oauth/token`,
            new URLSearchParams({ grant_type: 'client_credentials', client_id: KOHA_CLIENT_ID, client_secret: KOHA_CLIENT_SECRET }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, httpsAgent }
        );
        const token = authResponse.data.access_token;
        const client = axios.create({
            baseURL: KOHA_API_URL,
            headers: {
                Authorization: `Bearer ${token}`,
                'x-koha-library': '1' // Found in patron record
            },
            httpsAgent
        });

        console.log('--- Finding Patron ID ---');
        const patronRes = await client.get('/patrons', { params: { cardnumber: '063804780' } });
        const patronId = patronRes.data[0].patron_id;
        console.log('Patron ID:', patronId);

        console.log('\n--- Finding Item ID ---');
        // We know barcode=14000028 worked with external_id
        const itemRes = await client.get('/items', { params: { external_id: '14000028' } });
        const itemId = itemRes.data[0].item_id;
        console.log('Item ID:', itemId);

        console.log('\n--- Attempting POST /checkouts (v1 Standard) ---');
        try {
            const checkoutRes = await client.post('/checkouts', {
                patron_id: patronId,
                item_id: itemId
            });
            console.log('Checkout Success:', checkoutRes.status, checkoutRes.data);
        } catch (e) {
            console.log('Checkout Error:', e.response?.status, JSON.stringify(e.response?.data || e.message));
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

attemptCheckout();
