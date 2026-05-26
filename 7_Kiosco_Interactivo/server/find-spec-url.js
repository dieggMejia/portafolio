const axios = require('axios');
const https = require('https');
require('dotenv').config();

const KOHA_API_URL = process.env.KOHA_API_URL;
const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function findSpecUrl() {
    try {
        console.log('Fetching Swagger UI from:', `${KOHA_API_URL}/.html`);
        const res = await axios.get(`${KOHA_API_URL}/.html`, { httpsAgent });
        const html = res.data;

        console.log('--- Searching for spec URL ---');
        // Search for strings like "url:", "swagger.json", "openapi.json"
        const matches = html.match(/url\s*:\s*["']([^"']+)["']/g);
        console.log('Found matches:', matches);

        const jsonMatches = html.match(/["']([^"']+\.json)["']/g);
        console.log('JSON file matches:', jsonMatches);

    } catch (e) {
        console.error('Error:', e.message);
    }
}

findSpecUrl();
