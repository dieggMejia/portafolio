/**
 * Test: Koha Staff Interface Login + Checkout via Form
 * Uses manual cookie management (no axios-cookiejar-support)
 */
const axios = require('axios');
const https = require('https');
const fs = require('fs');
require('dotenv').config();

const KOHA_BASE_URL = process.env.KOHA_INTRANET_URL || 'https://biblioteca.uees.edu.sv:801';
const KOHA_USER = process.env.KOHA_STAFF_USER;
const KOHA_PASS = process.env.KOHA_STAFF_PASS;
const httpsAgent = new https.Agent({ rejectUnauthorized: false });

function extractCookies(response) {
    const setCookieHeaders = response.headers['set-cookie'];
    if (!setCookieHeaders) return '';
    return setCookieHeaders.map(c => c.split(';')[0]).join('; ');
}

async function testFormLogin() {
    console.log('=== Test: Koha Staff Form-Based Login ===\n');
    console.log(`URL: ${KOHA_BASE_URL}`);
    console.log(`User: ${KOHA_USER}`);
    console.log(`Pass: ${KOHA_PASS ? '***' + KOHA_PASS.slice(-3) : '(NOT SET)'}\n`);

    try {
        // Step 1: Login
        console.log('1️⃣  Enviando login...');
        const loginRes = await axios.post(
            `${KOHA_BASE_URL}/cgi-bin/koha/mainpage.pl`,
            new URLSearchParams({
                koha_login_context: 'intranet',
                userid: KOHA_USER,
                password: KOHA_PASS
            }).toString(),
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'User-Agent': 'UEES-Kiosk-Test/1.0'
                },
                httpsAgent,
                timeout: 20000,
                maxRedirects: 0,
                validateStatus: (s) => s < 500
            }
        );

        console.log(`   Status: ${loginRes.status}`);
        let cookies = extractCookies(loginRes);
        console.log(`   Cookies: ${cookies || '(none)'}`);

        // Follow redirect if 302
        if (loginRes.status === 302 || loginRes.status === 301) {
            const redirectUrl = loginRes.headers.location;
            console.log(`   Redirect → ${redirectUrl}`);
            const fullUrl = redirectUrl.startsWith('http')
                ? redirectUrl
                : `${KOHA_BASE_URL}${redirectUrl}`;

            const followRes = await axios.get(fullUrl, {
                headers: { 'Cookie': cookies, 'User-Agent': 'UEES-Kiosk-Test/1.0' },
                httpsAgent,
                timeout: 20000,
                validateStatus: (s) => s < 500
            });

            const moreCookies = extractCookies(followRes);
            if (moreCookies) cookies = `${cookies}; ${moreCookies}`;

            const html = typeof followRes.data === 'string' ? followRes.data : '';
            const isLoggedIn = html.includes('Log out') || html.includes('Cerrar sesión') || html.includes('logged_in_user');
            console.log(`   Login exitoso: ${isLoggedIn ? '✅ SÍ' : '❌ NO'}`);

            if (!isLoggedIn) {
                fs.writeFileSync('koha-login-response.html', html);
                console.log('   📄 HTML guardado en koha-login-response.html');
                return;
            }
        } else {
            const html = typeof loginRes.data === 'string' ? loginRes.data : '';
            const isLoggedIn = html.includes('Log out') || html.includes('Cerrar sesión');
            console.log(`   Login exitoso: ${isLoggedIn ? '✅ SÍ' : '⚠️  No redirigió, verificar HTML'}`);

            if (!isLoggedIn) {
                fs.writeFileSync('koha-login-response.html', html);
                console.log('   📄 HTML guardado en koha-login-response.html');
            }
        }

        console.log(`   Session cookies: ${cookies}\n`);

        // Step 2: Test checkout
        const TEST_CIP = '063804780';
        const TEST_BARCODE = '14000028';

        console.log(`2️⃣  Enviando checkout → CIP: ${TEST_CIP}, Barcode: ${TEST_BARCODE}...`);
        const checkoutRes = await axios.post(
            `${KOHA_BASE_URL}/cgi-bin/koha/circ/circulation.pl`,
            new URLSearchParams({
                borrowernumber: '',
                barcode: TEST_BARCODE,
                findborrower: TEST_CIP,
                duedatespec: '',
                stickyduedate: '0',
                op: 'checkout'
            }).toString(),
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Cookie': cookies,
                    'User-Agent': 'UEES-Kiosk-Test/1.0'
                },
                httpsAgent,
                timeout: 20000,
                maxRedirects: 5,
                validateStatus: (s) => s < 500
            }
        );

        console.log(`   Status: ${checkoutRes.status}`);
        const checkoutHtml = typeof checkoutRes.data === 'string' ? checkoutRes.data : '';

        // Check for known error patterns
        const checks = [
            ['no_borrower_found', '❌ Patron no encontrado'],
            ['Patron not found', '❌ Patron no encontrado'],
            ['ISSUED_TO_ANOTHER', '⚠️  Item ya prestado a otro'],
            ['already checked out', '⚠️  Item ya prestado'],
            ['DEBT', '⚠️  Patron con deudas'],
            ['DEBARRED', '⚠️  Patron bloqueado'],
            ['No item with barcode', '❌ Item no encontrado'],
            ['no_item_found', '❌ Item no encontrado'],
            ['id="login_userid"', '❌ Sesión expirada (página de login)']
        ];

        let foundIssue = false;
        for (const [pattern, msg] of checks) {
            if (checkoutHtml.includes(pattern)) {
                console.log(`   ${msg}`);
                foundIssue = true;
            }
        }

        if (!foundIssue) {
            console.log('   ✅ Checkout enviado sin errores detectados');
        }

        fs.writeFileSync('koha-checkout-response.html', checkoutHtml);
        console.log('\n   📄 HTML de respuesta guardado en koha-checkout-response.html');
        console.log(`   Tamaño: ${checkoutHtml.length} bytes`);

    } catch (error) {
        console.error('❌ Error:', error.message);
        if (error.response) {
            console.error('   HTTP Status:', error.response.status);
        }
    }
}

testFormLogin();
