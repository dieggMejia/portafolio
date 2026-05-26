const axios = require('axios');
const https = require('https');
require('dotenv').config();

const KOHA_API_URL = process.env.KOHA_API_URL;
const KOHA_CLIENT_ID = process.env.KOHA_CLIENT_ID;
const KOHA_CLIENT_SECRET = process.env.KOHA_CLIENT_SECRET;

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function findCheckout() {
    try {
        const authResponse = await axios.post(`${KOHA_API_URL}/oauth/token`,
            new URLSearchParams({ grant_type: 'client_credentials', client_id: KOHA_CLIENT_ID, client_secret: KOHA_CLIENT_SECRET }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, httpsAgent }
        );
        const token = authResponse.data.access_token;
        const client = axios.create({ baseURL: KOHA_API_URL, headers: { Authorization: `Bearer ${token}` }, httpsAgent });

        console.log('--- Searching for Checkout for Item 77179 ---');
        try {
            const res = await client.get('/checkouts', { params: { item_id: 77179 } });
            console.log('Checkout result:', JSON.stringify(res.data, null, 2));
            if (res.data && res.data.length > 0) {
                const checkoutId = res.data[0].checkout_id;
                console.log('Found Checkout ID:', checkoutId);
            }
        } catch (e) {
            console.log('GET /checkouts failed:', e.response?.status, e.response?.data);
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

findCheckout();
