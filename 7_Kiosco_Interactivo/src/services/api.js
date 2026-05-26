const API_BASE = 'http://localhost:3001/api';

export const api = {
    // Estudiantes
    async getStudent(cip) {
        const res = await fetch(`${API_BASE}/students/${cip}`);
        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.message || 'Error buscando estudiante');
        }
        return res.json();
    },

    async searchStudents(query) {
        const res = await fetch(`${API_BASE}/students?search=${encodeURIComponent(query)}`);
        return res.json();
    },

    // Acceso
    async getAreas() {
        const res = await fetch(`${API_BASE}/access/areas`);
        return res.json();
    },

    async registerAccess(cip, areaId) {
        const res = await fetch(`${API_BASE}/access`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cip, areaId })
        });
        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.message || 'Error registrando acceso');
        }
        return res.json();
    },

    async getTodayLogs() {
        const res = await fetch(`${API_BASE}/access/today`);
        return res.json();
    },

    // Admin
    async getStats() {
        const res = await fetch(`${API_BASE}/admin/stats`);
        return res.json();
    },

    async getReportByArea(from, to) {
        const params = new URLSearchParams();
        if (from) params.append('from', from);
        if (to) params.append('to', to);
        const res = await fetch(`${API_BASE}/admin/reports/by-area?${params}`);
        return res.json();
    },

    async getReportByCareer(from, to) {
        const params = new URLSearchParams();
        if (from) params.append('from', from);
        if (to) params.append('to', to);
        const res = await fetch(`${API_BASE}/admin/reports/by-career?${params}`);
        return res.json();
    },

    async getReportByDate(from, to) {
        const params = new URLSearchParams();
        if (from) params.append('from', from);
        if (to) params.append('to', to);
        const res = await fetch(`${API_BASE}/admin/reports/by-date?${params}`);
        return res.json();
    },

    async getRecentLogs(limit = 100) {
        const res = await fetch(`${API_BASE}/admin/reports/recent?limit=${limit}`);
        return res.json();
    },

    getExportUrl(from, to) {
        const params = new URLSearchParams();
        if (from) params.append('from', from);
        if (to) params.append('to', to);
        return `${API_BASE}/admin/export?${params}`;
    },

    // Préstamos
    async registerLoan(cip, itemType, inventoryCode) {
        const res = await fetch(`${API_BASE}/loans`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ cip, itemType, inventoryCode })
        });
        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.message || 'Error registrando préstamo');
        }
        return res.json();
    },

    async getLoanStats() {
        const res = await fetch(`${API_BASE}/loans/stats`);
        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.message || 'Error obteniendo estadísticas');
        }
        return res.json();
    },

    async getActiveLoans() {
        const res = await fetch(`${API_BASE}/loans/active`);
        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.message || 'Error obteniendo préstamos activos');
        }
        return res.json();
    },

    async returnLoan(id) {
        const res = await fetch(`${API_BASE}/loans/${id}/return`, {
            method: 'PATCH'
        });
        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.message || 'Error devolviendo préstamo');
        }
        return res.json();
    },

    async getBusyItems() {
        const res = await fetch(`${API_BASE}/loans/busy-items`);
        if (!res.ok) return [];
        return res.json();
    },

    async getRoomAvailability() {
        const res = await fetch(`${API_BASE}/rooms/availability`);
        if (!res.ok) return [];
        return res.json();
    },

    // Sincronización Real-Time
    async getKioskResources() {
        const res = await fetch(`${API_BASE}/sync/resources`);
        if (!res.ok) return [];
        return res.json();
    },

    // Devolución por código de barras
    async checkinBarcode(barcode) {
        const res = await fetch(`${API_BASE}/loans/checkin-barcode`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ barcode })
        });
        const data = await res.json();
        if (!res.ok) {
            throw new Error(data.error || 'Error procesando la devolución');
        }
        return data;
    },

    async forceSync() {
        const res = await fetch(`${API_BASE}/sync/force`);
        if (!res.ok) return { success: false };
        return res.json();
    },

    /**
     * Crea un EventSource para escuchar actualizaciones en tiempo real.
     * @param {Function} onMessage - Callback al recibir un mensaje
     * @returns {EventSource}
     */
    createSyncEventsSource(onMessage) {
        const source = new EventSource(`${API_BASE}/sync/events`);
        source.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                onMessage(data);
            } catch (err) {
                console.error('Error parseando evento SSE:', err);
            }
        };
        source.onerror = (err) => {
            console.error('Error en EventSource:', err);
        };
        return source;
    },

    // Reservaciones
    async checkReservation(cif) {
        const res = await fetch(`${API_BASE}/reservations/check?cif=${cif}`);
        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.error || 'Error verificando reserva');
        }
        return res.json();
    },

    async confirmCheckIn(id) {
        const res = await fetch(`${API_BASE}/reservations/check-in`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id })
        });
        if (!res.ok) {
            const error = await res.json();
            throw new Error(error.error || 'Error confirmando entrada');
        }
        return res.json();
    }
};
