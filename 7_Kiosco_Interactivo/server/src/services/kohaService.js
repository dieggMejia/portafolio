const axios = require('axios');
const https = require('https');

// ── Configuración ──
const KOHA_BASE_URL = process.env.KOHA_INTRANET_URL || 'https://biblioteca.uees.edu.sv:801';
const KOHA_USER = process.env.KOHA_STAFF_USER;
const KOHA_PASS = process.env.KOHA_STAFF_PASS;

// NOTA: Si el certificado de Koha está vencido o es auto-firmado,
// coordinar con el administrador para renovarlo. En producción debe ser true.
const httpsAgent = new https.Agent({ rejectUnauthorized: process.env.NODE_ENV === 'production' });

// ── Sesión persistente con cookies manuales ──
let sessionCookies = '';
let sessionValid = false;
let lastLoginAt = 0;
const SESSION_TTL_MS = 25 * 60 * 1000; // 25 minutos

/**
 * Extrae las cookies Set-Cookie de una respuesta HTTP y las combina.
 */
function extractCookies(response) {
    const setCookieHeaders = response.headers['set-cookie'];
    if (!setCookieHeaders) return '';

    return setCookieHeaders
        .map(c => c.split(';')[0]) // solo "nombre=valor"
        .join('; ');
}

/**
 * Combina cookies existentes con nuevas (las nuevas sobreescriben).
 */
function mergeCookies(existing, incoming) {
    if (!incoming) return existing;
    if (!existing) return incoming;

    const map = {};
    existing.split('; ').forEach(c => {
        const [k, ...v] = c.split('=');
        if (k) map[k.trim()] = v.join('=');
    });
    incoming.split('; ').forEach(c => {
        const [k, ...v] = c.split('=');
        if (k) map[k.trim()] = v.join('=');
    });

    return Object.entries(map).map(([k, v]) => `${k}=${v}`).join('; ');
}

/**
 * Inicia sesión en la interfaz administrativa de Koha.
 * POST /cgi-bin/koha/mainpage.pl  (formulario de login)
 */
async function login() {
    // Reutilizar sesión si aún es válida
    if (sessionValid && sessionCookies && (Date.now() - lastLoginAt) < SESSION_TTL_MS) {
        return sessionCookies;
    }

    console.log('🔑 [Koha Staff] Iniciando sesión en interfaz administrativa...');

    try {
        // Paso 1: Enviar credenciales al login de Koha
        const loginResponse = await axios.post(
            `${KOHA_BASE_URL}/cgi-bin/koha/mainpage.pl`,
            new URLSearchParams({
                koha_login_context: 'intranet',
                userid: KOHA_USER,
                password: KOHA_PASS
            }).toString(),
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'User-Agent': 'UEES-Kiosk/1.0'
                },
                httpsAgent,
                timeout: 20000,
                maxRedirects: 0, // No seguir redirects para capturar la cookie
                validateStatus: (status) => status < 500
            }
        );

        // Capturar cookies de la respuesta
        const cookies = extractCookies(loginResponse);
        if (cookies) {
            sessionCookies = mergeCookies(sessionCookies, cookies);
        }

        // Si Koha redirige (302), seguir manualmente con las cookies
        if (loginResponse.status === 302 || loginResponse.status === 301) {
            const redirectUrl = loginResponse.headers.location;
            const fullUrl = redirectUrl.startsWith('http')
                ? redirectUrl
                : `${KOHA_BASE_URL}${redirectUrl}`;

            const followResponse = await axios.get(fullUrl, {
                headers: {
                    'Cookie': sessionCookies,
                    'User-Agent': 'UEES-Kiosk/1.0'
                },
                httpsAgent,
                timeout: 20000,
                maxRedirects: 5,
                validateStatus: (status) => status < 500
            });

            const moreCookies = extractCookies(followResponse);
            if (moreCookies) {
                sessionCookies = mergeCookies(sessionCookies, moreCookies);
            }

            const html = typeof followResponse.data === 'string' ? followResponse.data : '';
            const isLoggedIn = html.includes('Log out') ||
                html.includes('Cerrar sesión') ||
                html.includes('logged_in_user') ||
                html.includes('mainpage');

            if (!isLoggedIn && !sessionCookies.includes('CGISESSID')) {
                throw new Error('Login falló: Koha no reconoció las credenciales');
            }
        }

        // Validar que tengamos una cookie de sesión
        if (!sessionCookies.includes('CGISESSID')) {
            // Intentar verificar con el HTML directo
            const html = typeof loginResponse.data === 'string' ? loginResponse.data : '';
            if (html.includes('Login') && !html.includes('Log out')) {
                throw new Error('Login falló: credenciales incorrectas');
            }
        }

        sessionValid = true;
        lastLoginAt = Date.now();
        console.log('✅ [Koha Staff] Sesión iniciada correctamente');

        return sessionCookies;

    } catch (error) {
        sessionValid = false;
        sessionCookies = '';
        const msg = error.response?.status
            ? `HTTP ${error.response.status}`
            : error.message;
        console.error(`❌ [Koha Staff] Error en login: ${msg}`);
        throw new Error(`No se pudo iniciar sesión en Koha: ${msg}`);
    }
}

/**
 * Registrar un checkout (préstamo) en Koha via formulario de circulación.
 * POST /cgi-bin/koha/circ/circulation.pl
 *
 * @param {string} cardnumber — CIF del estudiante (cardnumber en Koha)
 * @param {string} barcode    — Código de barras / inventario del ítem
 * @returns {Promise<{ success: boolean, message: string }>}
 * @throws {Error} Si Koha rechaza el checkout con error de estudiante
 */
async function checkoutItem(cardnumber, barcode) {
    try {
        console.log(`📚 [Koha Staff] Checkout → Patron: ${cardnumber}, Item: ${barcode}`);

        const cookies = await login();

        // Enviar formulario de checkout a circulation.pl
        const response = await axios.post(
            `${KOHA_BASE_URL}/cgi-bin/koha/circ/circulation.pl`,
            new URLSearchParams({
                borrowernumber: '',
                barcode: barcode,
                findborrower: cardnumber,
                duedatespec: '',
                stickyduedate: '0',
                op: 'checkout'
            }).toString(),
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Cookie': cookies,
                    'User-Agent': 'UEES-Kiosk/1.0'
                },
                httpsAgent,
                timeout: 20000,
                maxRedirects: 5,
                validateStatus: (status) => status < 500
            }
        );

        // Actualizar cookies si Koha envía nuevas
        const newCookies = extractCookies(response);
        if (newCookies) {
            sessionCookies = mergeCookies(sessionCookies, newCookies);
        }

        const html = typeof response.data === 'string' ? response.data : '';

        // ── Manejo automático de confirmación ──
        // Si Koha pide confirmación (ej: item ya prestado, multa pequeña, etc.)
        if (html.includes('id="circ_needsconfirmation"') || html.includes('confirm_checkout')) {
            console.log('⚠️ [Koha Staff] Préstamo requiere confirmación manual, re-enviando con flags...');

            const confirmResponse = await axios.post(
                `${KOHA_BASE_URL}/cgi-bin/koha/circ/circulation.pl`,
                new URLSearchParams({
                    borrowernumber: '',
                    barcode: barcode,
                    findborrower: cardnumber,
                    duedatespec: '',
                    stickyduedate: '0',
                    op: 'checkout',
                    issueconfirmed: '1',     // Forzar confirmación de préstamo
                    debt_confirmed: '1',     // Forzar confirmación de deuda/bloqueo
                    override_limit: '1'      // Forzar si hay límites de cantidad
                }).toString(),
                {
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                        'Cookie': cookies,
                        'User-Agent': 'UEES-Kiosk/1.0'
                    },
                    httpsAgent,
                    timeout: 20000,
                    maxRedirects: 5,
                    validateStatus: (status) => status < 500
                }
            );

            const finalHtml = typeof confirmResponse.data === 'string' ? confirmResponse.data : '';
            // Verificar si tras confirmar aún hay errores o si ya se ve el éxito
            if (finalHtml.includes('id="circ_needsconfirmation"')) {
                throw new Error('Koha requiere una intervención manual del bibliotecario para este préstamo');
            }

            console.log(`✅ [Koha Staff] Checkout confirmado y finalizado`);
            return { success: true, message: 'Checkout confirmado en Koha' };
        }

        // ── Validación de errores conocidos ──
        if (html.includes('no_borrower_found') ||
            html.includes('Patron not found') ||
            html.includes('no se encontró al prestatario') ||
            html.includes('No patron matched')) {
            const err = new Error('Estudiante no encontrado en el catálogo de Koha');
            err.kohaStatus = 404;
            err.kohaDetail = 'no_borrower_found';
            throw err;
        }

        if (html.includes('DEBT') || html.includes('DEBARRED') ||
            html.includes('patron_restricted') || html.includes('debarred')) {
            const err = new Error('El estudiante está bloqueado o tiene deudas en Koha');
            err.kohaStatus = 403;
            err.kohaDetail = 'patron_blocked';
            throw err;
        }

        if (html.includes('ISSUED_TO_ANOTHER') || html.includes('already checked out') ||
            html.includes('ya prestado')) {
            const err = new Error('El artículo ya está prestado a otro usuario en Koha');
            err.kohaStatus = 409;
            err.kohaDetail = 'already_checked_out';
            throw err;
        }

        if (html.includes('item not found') || html.includes('no_item_found') ||
            html.includes('No item with barcode')) {
            const err = new Error('Artículo no encontrado en el catálogo de Koha');
            err.kohaStatus = 404;
            err.kohaDetail = 'no_item_found';
            throw err;
        }

        // Si el HTML contiene la página de login, la sesión expiró
        if (html.includes('id="login_userid"') && !html.includes('Log out')) {
            sessionValid = false;
            sessionCookies = '';
            const err = new Error('Sesión de Koha expiró. Reintenta.');
            err.kohaStatus = 401;
            err.kohaDetail = 'session_expired';
            throw err;
        }

        console.log(`✅ [Koha Staff] Checkout enviado exitosamente`);
        return { success: true, message: 'Checkout registrado en Koha' };

    } catch (error) {
        if (error.kohaStatus) throw error;

        const msg = error.response?.status
            ? `HTTP ${error.response.status}`
            : error.message;
        console.error(`❌ [Koha Staff] Error en checkout: ${msg}`);

        const kohaError = new Error('Error de comunicación con Koha');
        kohaError.kohaStatus = 500;
        kohaError.kohaDetail = msg;
        throw kohaError;
    }
}

/**
 * Registrar un checkin (devolución) en Koha via formulario de circulación.
 * POST /cgi-bin/koha/circ/returns.pl
 *
 * @param {string} barcode — Código de barras / inventario del ítem
 * @returns {Promise<{ success: boolean, message: string, kohaError?: boolean }>}
 */
async function checkinItem(barcode) {
    try {
        console.log(`📚 [Koha Staff] Checkin → Item: ${barcode}`);

        const cookies = await login();

        const response = await axios.post(
            `${KOHA_BASE_URL}/cgi-bin/koha/circ/returns.pl`,
            new URLSearchParams({
                barcode: barcode,
                op: 'checkin'
            }).toString(),
            {
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Cookie': cookies,
                    'User-Agent': 'UEES-Kiosk/1.0'
                },
                httpsAgent,
                timeout: 20000,
                maxRedirects: 5,
                validateStatus: (status) => status < 500
            }
        );

        const newCookies = extractCookies(response);
        if (newCookies) {
            sessionCookies = mergeCookies(sessionCookies, newCookies);
        }

        const html = typeof response.data === 'string' ? response.data : '';

        if (html.includes('not_checked_out') || html.includes('not checked out')) {
            console.warn(`⚠️ [Koha Staff] Item ${barcode} no estaba prestado en Koha`);
        }

        console.log(`✅ [Koha Staff] Checkin enviado exitosamente`);
        return { success: true, message: 'Checkin registrado en Koha' };

    } catch (error) {
        const msg = error.response?.status
            ? `HTTP ${error.response.status}`
            : error.message;
        console.error(`❌ [Koha Staff] Error en checkin: ${msg}`);

        return {
            success: false,
            kohaError: true,
            message: `Error de comunicación con Koha: ${msg}`
        };
    }
}

/**
 * Consulta la disponibilidad real de un ítem en Koha.
 * Accede a la página de detalles del ítem y verifica si está prestado.
 * 
 * @param {string} barcodeOrItemnumber 
 * @returns {Promise<boolean>} true si está disponible (no prestado), false si está ocupado
 */
async function getItemAvailability(barcodeOrItemnumber) {
    try {
        console.log(`🔍 [Koha Staff] Verificando disponibilidad real → Item: ${barcodeOrItemnumber}`);
        const cookies = await login();

        // Intentamos buscar por itemnumber en moredetail.pl
        // Nota: Si es barcode, Koha suele redirigir o fallar aquí, pero para este sistema usamos itemnumbers.
        const response = await axios.get(
            `${KOHA_BASE_URL}/cgi-bin/koha/catalogue/moredetail.pl?itemnumber=${barcodeOrItemnumber}`,
            {
                headers: { 'Cookie': cookies, 'User-Agent': 'UEES-Kiosk/1.0' },
                httpsAgent,
                timeout: 15000,
                validateStatus: (status) => status < 500
            }
        );

        const html = typeof response.data === 'string' ? response.data : '';

        // Si no se encuentra el ítem
        if (html.includes('Item not found') || html.includes('Ítem no encontrado')) {
            console.warn(`⚠️ [Koha Staff] Item ${barcodeOrItemnumber} no encontrado para verificación.`);
            return true; // Asumimos disponible para no bloquear falsamente
        }

        // En Koha Staff, si un item está prestado suele decir "Checked out to" o "Prestado a"
        // seguido de un link al usuario.
        const isBusy = html.includes('Checked out to') ||
            html.includes('Prestado a') ||
            html.includes('On loan') ||
            html.includes('En préstamo');

        console.log(`📊 [Koha Staff] Item ${barcodeOrItemnumber} | Ocupado: ${isBusy}`);
        return !isBusy;

    } catch (error) {
        console.error(`❌ [Koha Staff] Error verificando disponibilidad: ${error.message}`);
        return true; // Fall-safe: si falla la conexión, permitirmos el uso (mejor falso disponible que falso bloqueo)
    }
}

/**
 * Registrar un checkin (devolución) en Koha mediante API REST v1.
 * 
 * @param {string} barcode 
 */
async function checkinItemRest(barcode) {
    try {
        console.log(`📡 [Koha REST] Checkin API → Barcode: ${barcode}`);

        // 1. Obtener Token
        const authResponse = await axios.post(`${KOHA_BASE_URL}/api/v1/oauth/token`,
            new URLSearchParams({
                grant_type: 'client_credentials',
                client_id: process.env.KOHA_CLIENT_ID,
                client_secret: process.env.KOHA_CLIENT_SECRET
            }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, httpsAgent }
        );
        const token = authResponse.data.access_token;

        // 2. Ejecutar Checkin
        const response = await axios.post(
            `${KOHA_BASE_URL}/api/v1/checkouts/checkin`,
            { item_barcode: barcode },
            {
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                httpsAgent
            }
        );

        console.log(`✅ [Koha REST] Checkin exitoso: ${response.status}`);
        return { success: true };

    } catch (error) {
        const msg = error.response?.data?.error || error.message;
        console.error(`❌ [Koha REST] Checkin falló: ${msg}`);

        // Si el REST falla (ej: no configurado), intentamos con el de Staff como fall-back
        console.log('🔄 [Koha] Reintentando vía Interfaz Staff...');
        return await checkinItem(barcode);
    }
}

/**
 * Obtiene el conteo de préstamos activos de un usuario mediante API REST v1.
 * 
 * @param {string} cardnumber
 * @returns {Promise<number>}
 */
async function getUserLoanCount(cardnumber) {
    try {
        // 1. Obtener Token
        const authResponse = await axios.post(`${KOHA_BASE_URL}/api/v1/oauth/token`,
            new URLSearchParams({
                grant_type: 'client_credentials',
                client_id: process.env.KOHA_CLIENT_ID,
                client_secret: process.env.KOHA_CLIENT_SECRET
            }).toString(),
            { headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, httpsAgent }
        );
        const token = authResponse.data.access_token;

        // 2. Consultar Checkouts (préstamos)
        const response = await axios.get(
            `${KOHA_BASE_URL}/api/v1/checkouts`,
            {
                params: { cardnumber: cardnumber },
                headers: {
                    'Authorization': `Bearer ${token}`
                },
                httpsAgent
            }
        );

        return response.data.length || 0;

    } catch (error) {
        if (error.response) {
            console.error(`❌ [Koha REST] Error consultando préstamos de ${cardnumber}:`, error.response.status, JSON.stringify(error.response.data));
        } else {
            console.error(`❌ [Koha REST] Error consultando préstamos de ${cardnumber}:`, error.message);
        }
        return -1; // Error
    }
}

module.exports = { checkoutItem, checkinItem, checkinItemRest, getItemAvailability, getUserLoanCount };
