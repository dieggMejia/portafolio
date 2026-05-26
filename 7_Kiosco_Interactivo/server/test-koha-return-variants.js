const axios = require('axios');
const https = require('https');
require('dotenv').config();

const KOHA_API_URL = process.env.KOHA_API_URL;
const KOHA_CLIENT_ID = process.env.KOHA_CLIENT_ID;
const KOHA_CLIENT_SECRET = process.env.KOHA_CLIENT_SECRET;

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function findCheckoutIdManual() {
    try {
        const authResponse = await axios.post(`${KOHA_API_URL}/oauth/token`,
            new URLSearchParams({ grant_type: 'client_credentials', client_id: KOHA_CLIENT_ID, client_secret: KOHA_CLIENT_SECRET }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, httpsAgent }
        );
        const token = authResponse.data.access_token;
        const client = axios.create({ baseURL: KOHA_API_URL, headers: { Authorization: `Bearer ${token}` }, httpsAgent });

        console.log('--- Fetching Checkouts ---');
        const res = await client.get('/checkouts');
        console.log(`Fetched ${res.data.length} checkouts.`);

        const targetItemId = 77179;
        const targetBarcode = '14000028';

        const checkout = res.data.find(c => c.item_id === targetItemId || (c.item && c.item.barcode === targetBarcode));

        if (checkout) {
            console.log('FOUND CHECKOUT:', JSON.stringify(checkout, null, 2));
            const cid = checkout.checkout_id;

            console.log('\n--- Testing Return Routes for Checkout ID:', cid, '---');
            const returnPaths = [
                `/checkouts/${cid}/return`,
                `/checkouts/${cid}/checkin`,
                `/checkouts/${cid}/terminate`,
                `/checkouts/${cid}` // DELETE method
            ];

            for (const p of returnPaths) {
                try {
                    const method = p === `/checkouts/${cid}` ? 'delete' : 'post';
                    const retRes = await client[method](p);
                    console.log(`${method.toUpperCase()} ${p}: ${retRes.status}`);
                } catch (e) {
                    console.log(`${p}: ${e.response?.status}`);
                }
            }
        } else {
            console.log('Checkout not found in current list.');
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

findCheckoutIdManual();
