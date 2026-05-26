const axios = require('axios');
const https = require('https');
require('dotenv').config();

const KOHA_API_URL = process.env.KOHA_API_URL;
const KOHA_CLIENT_ID = process.env.KOHA_CLIENT_ID;
const KOHA_CLIENT_SECRET = process.env.KOHA_CLIENT_SECRET;

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function manualCheckoutSearch() {
    try {
        const authResponse = await axios.post(`${KOHA_API_URL}/oauth/token`,
            new URLSearchParams({ grant_type: 'client_credentials', client_id: KOHA_CLIENT_ID, client_secret: KOHA_CLIENT_SECRET }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, httpsAgent }
        );
        const token = authResponse.data.access_token;
        const client = axios.create({ baseURL: KOHA_API_URL, headers: { Authorization: `Bearer ${token}` }, httpsAgent });

        console.log('--- Fetching all checkouts ---');
        const res = await client.get('/checkouts', { params: { _limit: 100 } });
        console.log(`Total checkouts fetched: ${res.data.length}`);

        const targetItemId = 77179;
        const targetBarcode = '14000028';

        const found = res.data.find(c => c.item_id === targetItemId || c.item?.barcode === targetBarcode);

        if (found) {
            console.log('FOUND CHECKOUT:', JSON.stringify(found, null, 2));
        } else {
            console.log('Item not found in the first 100 checkouts.');
            // Try to search by item_id using the x-koha-query header if possible
            try {
                const queryRes = await client.get('/checkouts', {
                    headers: { 'x-koha-query': JSON.stringify({ item_id: targetItemId }) }
                });
                console.log('Search via x-koha-query:', queryRes.data.length);
            } catch (e) {
                console.log('x-koha-query search failed.');
            }
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

manualCheckoutSearch();
