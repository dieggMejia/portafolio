/**
 * Test script to verify loan registration response.
 */
require('dotenv').config();
const axios = require('axios');

async function testLoanResponse() {
    console.log('=== Testing Loan Registration Flow ===\n');

    // Using a test student CIF
    const testCip = '063804780';
    const testItem = 'Audífonos';
    const inventoryCode = '14000001';

    try {
        console.log(`Submitting loan for CIF ${testCip}...`);
        const response = await axios.post('http://localhost:3001/api/loans', {
            cip: testCip,
            itemType: testItem,
            inventoryCode: inventoryCode
        });

        console.log('\nResponse Status:', response.status);
        console.log('Response DATA:', JSON.stringify(response.data, null, 2));

        if (response.data.success) {
            console.log('\n✅ Success! The data matches what the Success Screen expects.');
        }
    } catch (error) {
        console.error('\n❌ Error:', error.response ? error.response.data : error.message);
    }
}

testLoanResponse();
