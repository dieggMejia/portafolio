import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import {
    BarChart3, Users, Calendar, Download, RefreshCw,
    TrendingUp, MapPin, GraduationCap, Clock, ArrowLeft
} from 'lucide-react';

export default function AdminReports() {
    const [stats, setStats] = useState(null);
    const [areaReport, setAreaReport] = useState([]);
    const [careerReport, setCareerReport] = useState([]);
    const [dateReport, setDateReport] = useState([]);
    const [recentLogs, setRecentLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('overview');
    const [dateRange, setDateRange] = useState({
        from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        to: new Date().toISOString().split('T')[0]
    });

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);
        try {
            const [statsData, areaData, careerData, dateData, logsData] = await Promise.all([
                api.getStats(),
                api.getReportByArea(dateRange.from, dateRange.to),
                api.getReportByCareer(dateRange.from, dateRange.to),
                api.getReportByDate(dateRange.from, dateRange.to),
                api.getRecentLogs(50)
            ]);

            setStats(statsData);
            setAreaReport(areaData);
            setCareerReport(careerData);
            setDateReport(dateData);
            setRecentLogs(logsData);
        } catch (error) {
            console.error('Error cargando datos:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleDateChange = (field, value) => {
        setDateRange(prev => ({ ...prev, [field]: value }));
    };

    const handleFilter = () => {
        loadData();
    };

    const handleExport = () => {
        const url = api.getExportUrl(dateRange.from, dateRange.to);
        window.open(url, '_blank');
    };

    const maxAreaVisits = Math.max(...areaReport.map(a => a.visits), 1);
    const maxCareerVisits = Math.max(...careerReport.map(c => c.visits), 1);

    return (
        <div className="admin-container">
            {/* Header */}
            <header className="admin-header">
                <div className="admin-header-left">
                    <a href="/kiosk" className="admin-back-btn">
                        <ArrowLeft size={20} />
                        Volver al Kiosco
                    </a>
                    <h1><BarChart3 size={28} /> Panel Administrativo</h1>
                </div>
                <div className="admin-header-right">
                    <button onClick={loadData} className="admin-btn-icon" title="Actualizar">
                        <RefreshCw size={20} className={loading ? 'spin' : ''} />
                    </button>
                    <button onClick={handleExport} className="admin-btn-primary">
                        <Download size={18} /> Exportar CSV
                    </button>
                </div>
            </header>

            {/* Date Filter */}
            <div className="admin-filters">
                <div className="admin-date-range">
                    <label>Desde:</label>
                    <input
                        type="date"
                        value={dateRange.from}
                        onChange={(e) => handleDateChange('from', e.target.value)}
                    />
                    <label>Hasta:</label>
                    <input
                        type="date"
                        value={dateRange.to}
                        onChange={(e) => handleDateChange('to', e.target.value)}
                    />
                    <button onClick={handleFilter} className="admin-btn-secondary">
                        Filtrar
                    </button>
                </div>
            </div>

            {/* Stats Cards */}
            {stats && (
                <div className="admin-stats-grid">
                    <div className="admin-stat-card">
                        <div className="stat-icon blue"><Users size={24} /></div>
                        <div className="stat-info">
                            <span className="stat-value">{stats.students.active.toLocaleString()}</span>
                            <span className="stat-label">Estudiantes Activos</span>
                        </div>
                    </div>
                    <div className="admin-stat-card">
                        <div className="stat-icon green"><TrendingUp size={24} /></div>
                        <div className="stat-info">
                            <span className="stat-value">{stats.visits.today}</span>
                            <span className="stat-label">Visitas Hoy</span>
                        </div>
                    </div>
                    <div className="admin-stat-card">
                        <div className="stat-icon purple"><Calendar size={24} /></div>
                        <div className="stat-info">
                            <span className="stat-value">{stats.visits.week}</span>
                            <span className="stat-label">Última Semana</span>
                        </div>
                    </div>
                    <div className="admin-stat-card">
                        <div className="stat-icon orange"><BarChart3 size={24} /></div>
                        <div className="stat-info">
                            <span className="stat-value">{stats.visits.month}</span>
                            <span className="stat-label">Último Mes</span>
                        </div>
                    </div>
                </div>
            )}

            {/* Tabs */}
            <div className="admin-tabs">
                <button
                    className={`admin-tab ${activeTab === 'overview' ? 'active' : ''}`}
                    onClick={() => setActiveTab('overview')}
                >
                    <MapPin size={18} /> Por Área
                </button>
                <button
                    className={`admin-tab ${activeTab === 'career' ? 'active' : ''}`}
                    onClick={() => setActiveTab('career')}
                >
                    <GraduationCap size={18} /> Por Carrera
                </button>
                <button
                    className={`admin-tab ${activeTab === 'recent' ? 'active' : ''}`}
                    onClick={() => setActiveTab('recent')}
                >
                    <Clock size={18} /> Registros Recientes
                </button>
            </div>

            {/* Tab Content */}
            <div className="admin-content">
                {/* By Area */}
                {activeTab === 'overview' && (
                    <div className="admin-chart-container">
                        <h3>Visitas por Área</h3>
                        <div className="admin-bar-chart">
                            {areaReport.map(area => (
                                <div key={area.id} className="bar-row">
                                    <span className="bar-label">{area.name}</span>
                                    <div className="bar-container">
                                        <div
                                            className="bar-fill"
                                            style={{ width: `${(area.visits / maxAreaVisits) * 100}%` }}
                                        ></div>
                                        <span className="bar-value">{area.visits}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* By Career */}
                {activeTab === 'career' && (
                    <div className="admin-chart-container">
                        <h3>Visitas por Carrera (Top 10)</h3>
                        <div className="admin-bar-chart">
                            {careerReport.slice(0, 10).map((item, idx) => (
                                <div key={idx} className="bar-row">
                                    <span className="bar-label">{item.career}</span>
                                    <div className="bar-container">
                                        <div
                                            className="bar-fill career"
                                            style={{ width: `${(item.visits / maxCareerVisits) * 100}%` }}
                                        ></div>
                                        <span className="bar-value">{item.visits}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Recent Logs */}
                {activeTab === 'recent' && (
                    <div className="admin-table-container">
                        <h3>Últimos Registros</h3>
                        <table className="admin-table">
                            <thead>
                                <tr>
                                    <th>Fecha/Hora</th>
                                    <th>CIP</th>
                                    <th>Nombre</th>
                                    <th>Carrera</th>
                                    <th>Área</th>
                                </tr>
                            </thead>
                            <tbody>
                                {recentLogs.map(log => (
                                    <tr key={log.id}>
                                        <td>{new Date(log.entryTime).toLocaleString('es-EC')}</td>
                                        <td><code>{log.student.cip}</code></td>
                                        <td>{log.student.fullName}</td>
                                        <td>{log.student.career}</td>
                                        <td><span className="area-badge">{log.area.name}</span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
