const axios = require('axios');
const https = require('https');
require('dotenv').config();

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function findCheckoutAction() {
    try {
        const authResponse = await axios.post('https://biblioteca.uees.edu.sv:801/api/v1/oauth/token',
            new URLSearchParams({
                grant_type: 'client_credentials',
                client_id: process.env.KOHA_CLIENT_ID,
                client_secret: process.env.KOHA_CLIENT_SECRET
            }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, httpsAgent }
        );
        const token = authResponse.data.access_token;
        const client = axios.create({
            baseURL: 'https://biblioteca.uees.edu.sv:801/api/v1',
            headers: { Authorization: `Bearer ${token}` },
            httpsAgent
        });

        const patron_id = 25229;
        const item_id = 77179;

        const payload = { patron_id, item_id };
        const paths = [
            '/checkouts', '/checkout',
            '/issues', '/issue',
            '/circulation/checkouts', '/circulation/checkout',
            '/circulation/issue',
            '/patrons/25229/checkouts',
            '/items/77179/checkouts'
        ];

        for (const p of paths) {
            try {
                const res = await client.post(p, payload);
                console.log(`POST ${p}: ${res.status}`);
            } catch (e) {
                if (e.response?.status !== 404) {
                    console.log(`POST ${p}: ${e.response?.status} - ${JSON.stringify(e.response?.data)}`);
                }
            }
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

findCheckoutAction();
