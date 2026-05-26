const axios = require('axios');
const https = require('https');
require('dotenv').config();

const KOHA_API_URL = process.env.KOHA_API_URL;
const KOHA_CLIENT_ID = process.env.KOHA_CLIENT_ID;
const KOHA_CLIENT_SECRET = process.env.KOHA_CLIENT_SECRET;

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function discoverCheckin() {
    try {
        const authResponse = await axios.post(`${KOHA_API_URL}/oauth/token`,
            new URLSearchParams({ grant_type: 'client_credentials', client_id: KOHA_CLIENT_ID, client_secret: KOHA_CLIENT_SECRET }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, httpsAgent }
        );
        const token = authResponse.data.access_token;
        const client = axios.create({ baseURL: KOHA_API_URL, headers: { Authorization: `Bearer ${token}` }, httpsAgent });

        const itemId = 77179;
        const paths = [
            `/items/${itemId}/return`,
            `/items/${itemId}/checkin`,
            `/items/${itemId}/checkins`,
            `/checkouts/${itemId}/return`, // if itemId used as checkoutId accidentally
            '/checkin',
            '/checkins',
            '/return',
            '/returns'
        ];

        console.log('--- Testing Checkin Permutations (POST) ---');
        for (const p of paths) {
            try {
                const res = await client.post(p, { barcode: '14000028', item_id: itemId });
                console.log(`POST ${p}: ${res.status}`);
            } catch (e) {
                if (e.response?.status !== 404) {
                    console.log(`POST ${p}: ${e.response?.status} !! Found something !!`);
                }
            }
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

discoverCheckin();
