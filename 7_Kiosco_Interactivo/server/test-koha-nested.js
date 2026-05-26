const axios = require('axios');
const https = require('https');
require('dotenv').config();

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function testNestedCheckouts() {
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

        const pId = 25229;
        const iId = 77179;
        const lId = 1;

        const attempts = [
            { path: `/libraries/${lId}/checkouts`, data: { patron_id: pId, item_id: iId } },
            { path: `/patrons/${pId}/checkouts`, data: { item_id: iId } },
            { path: `/items/${iId}/checkouts`, data: { patron_id: pId } },
            { path: `/checkouts`, data: { patron_id: pId, item_id: iId } }
        ];

        for (const a of attempts) {
            try {
                console.log(`Testing POST ${a.path}...`);
                const res = await client.post(a.path, a.data);
                console.log(`SUCCESS ${a.path}: ${res.status}`);
            } catch (e) {
                if (e.response?.status !== 404) {
                    console.log(`FOUND ${a.path}: ${e.response?.status} - ${JSON.stringify(e.response?.data)}`);
                } else {
                    console.log(`404 ${a.path}`);
                }
            }
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

testNestedCheckouts();
