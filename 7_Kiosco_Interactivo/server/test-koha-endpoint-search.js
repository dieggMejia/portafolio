const axios = require('axios');
const https = require('https');
require('dotenv').config();

const KOHA_API_URL = process.env.KOHA_API_URL;
const KOHA_CLIENT_ID = process.env.KOHA_CLIENT_ID;
const KOHA_CLIENT_SECRET = process.env.KOHA_CLIENT_SECRET;

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function findProperEndpoint() {
    try {
        const authResponse = await axios.post(`${KOHA_API_URL}/oauth/token`,
            new URLSearchParams({ grant_type: 'client_credentials', client_id: KOHA_CLIENT_ID, client_secret: KOHA_CLIENT_SECRET }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, httpsAgent }
        );
        const token = authResponse.data.access_token;
        const client = axios.create({ baseURL: KOHA_API_URL, headers: { Authorization: `Bearer ${token}` }, httpsAgent });

        const patronId = 25229;
        const itemId = 77179;

        const attempts = [
            { path: `/patrons/${patronId}/checkouts`, data: { item_id: itemId } },
            { path: `/checkouts`, data: { patron_id: patronId, item_id: itemId } },
            { path: `/circulation/checkouts`, data: { patron_id: patronId, item_id: itemId } },
            { path: `/items/${itemId}/checkout`, data: { patron_id: patronId } }
        ];

        for (const a of attempts) {
            try {
                const res = await client.post(a.path, a.data);
                console.log(`POST ${a.path}: ${res.status}`);
            } catch (e) {
                console.log(`POST ${a.path}: ${e.response?.status} ${JSON.stringify(e.response?.data).substring(0, 100)}`);
            }
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

findProperEndpoint();
