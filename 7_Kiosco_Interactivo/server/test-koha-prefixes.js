const axios = require('axios');
const https = require('https');
require('dotenv').config();

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function testPrefixes() {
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

        const prefixes = [
            'https://biblioteca.uees.edu.sv:801/api/v1',
            'https://biblioteca.uees.edu.sv:801/api',
            'https://biblioteca.uees.edu.sv:801'
        ];

        const endpoints = ['/checkouts', '/circulation/checkouts', '/issues'];

        for (const pre of prefixes) {
            for (const ep of endpoints) {
                const url = pre + ep;
                try {
                    const res = await axios.post(url, {}, {
                        headers: { Authorization: `Bearer ${token}` },
                        httpsAgent
                    });
                    console.log(`POST ${url}: ${res.status}`);
                } catch (e) {
                    if (e.response?.status !== 404) {
                        console.log(`POST ${url}: ${e.response?.status} !! FOUND !!`);
                    }
                }
            }
        }

    } catch (error) {
        console.error('Error:', error.message);
    }
}

testPrefixes();
