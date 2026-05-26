const axios = require('axios');
const https = require('https');
require('dotenv').config();

const KOHA_API_URL = process.env.KOHA_API_URL;
const KOHA_CLIENT_ID = process.env.KOHA_CLIENT_ID;
const KOHA_CLIENT_SECRET = process.env.KOHA_CLIENT_SECRET;

const httpsAgent = new https.Agent({ rejectUnauthorized: false });

async function testKoha() {
    try {
        console.log('--- Testing Koha Auth ---');
        const authResponse = await axios.post(
            `${KOHA_API_URL}/oauth/token`,
            new URLSearchParams({
                grant_type: 'client_credentials',
                client_id: KOHA_CLIENT_ID,
                client_secret: KOHA_CLIENT_SECRET
            }).toString(),
            {
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                httpsAgent
            }
        );
        const token = authResponse.data.access_token;
        console.log('Token obtained successfully');

        const client = axios.create({
            baseURL: KOHA_API_URL,
            headers: { Authorization: `Bearer ${token}` },
            httpsAgent
        });

        console.log('\n--- Testing Patron Search ---');
        try {
            const patronRes = await client.get('/patrons', {
                params: { cardnumber: '063804780' }
            });
            console.log('Patron Search Result:', JSON.stringify(patronRes.data, null, 2));
        } catch (e) {
            console.error('Patron Search Error:', e.response?.status, e.response?.data || e.message);
        }

        console.log('\n--- Testing Checkout Endpoint (Standard) ---');
        try {
            const checkoutRes = await client.post('/checkouts', {
                patron_id: 1, // dummy
                item_id: 1 // dummy
            });
            console.log('Checkout Standard Result:', checkoutRes.status);
        } catch (e) {
            console.log('Checkout Standard Error (Expected if IDs wrong):', e.response?.status, e.response?.data || e.message);
        }

        console.log('\n--- Testing Circulation Checkout (User requested) ---');
        try {
            const circRes = await client.post('/circulation/checkouts', {
                patron_cardnumber: '063804780',
                item_barcode: '14000028'
            });
            console.log('Circulation Checkout Result:', circRes.status);
        } catch (e) {
            console.log('Circulation Checkout Error:', e.response?.status, e.response?.data || e.message);
        }

    } catch (error) {
        console.error('General Error:', error.message);
    }
}

testKoha();
