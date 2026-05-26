const axios = require('axios');
const https = require('https');
const fs = require('fs');
require('dotenv').config();

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function discoverRoot() {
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

        console.log('--- GET /api/v1 ---');
        const res = await axios.get('https://biblioteca.uees.edu.sv:801/api/v1', {
            headers: { Authorization: `Bearer ${token}` },
            httpsAgent
        });
        console.log('Status:', res.status);
        fs.writeFileSync('koha-discovery.json', JSON.stringify(res.data, null, 2));
        console.log('Discovery saved.');

    } catch (error) {
        console.error('Error:', error.message);
        if (error.response) console.log('Data:', error.response.data);
    }
}

discoverRoot();
