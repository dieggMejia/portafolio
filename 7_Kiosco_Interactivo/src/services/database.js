
const DB_KEYS = {
  USERS: 'library_users',
  ROOMS: 'library_rooms',
  LOGS: 'library_logs',
  SURVEYS: 'library_surveys',
  SESSION: 'library_session',
  STUDENTS: 'students' // Keeping user's key for consistency if needed, but will map standard
};

const INITIAL_DATA = {
  users: [
    { id: 1, username: 'admin', cif: 'ADMIN01', role: 'admin', name: 'Administrador', faculty: 'Administración', career: 'N/A', sex: 'M' }
  ],
  rooms: [
    { id: 'R01', name: 'Sala de Estudio 1', capacity: 4, type: 'Estudio', available: true, features: ['Wifi', 'Pizarra', 'AC'] },
    { id: 'R02', name: 'Sala de Estudio 2', capacity: 4, type: 'Estudio', available: true, features: ['Wifi', 'Pizarra', 'AC'] },
    { id: 'R03', name: 'Sala de Estudio 3', capacity: 4, type: 'Estudio', available: true, features: ['Wifi', 'Pizarra', 'AC'] },
    { id: 'R04', name: 'Sala Cristiana', capacity: 10, type: 'Espiritual', available: true, features: ['Silencio', 'Alfombra', 'AC'] },
    { id: 'R05', name: 'Sala de Lectura General', capacity: 20, type: 'Lectura', available: true, features: ['Silencio', 'Luz natural'] }
  ],
  logs: [],
  surveys: []
};

class LibraryDatabase {
  constructor() {
    this.init();
  }

  init() {
    if (!localStorage.getItem(DB_KEYS.USERS)) {
      localStorage.setItem(DB_KEYS.USERS, JSON.stringify(INITIAL_DATA.users));
    }
    if (!localStorage.getItem(DB_KEYS.ROOMS)) {
      localStorage.setItem(DB_KEYS.ROOMS, JSON.stringify(INITIAL_DATA.rooms));
    }
    if (!localStorage.getItem(DB_KEYS.LOGS)) {
      localStorage.setItem(DB_KEYS.LOGS, JSON.stringify(INITIAL_DATA.logs));
    }
    if (!localStorage.getItem(DB_KEYS.SURVEYS)) {
      localStorage.setItem(DB_KEYS.SURVEYS, JSON.stringify(INITIAL_DATA.surveys));
    }
    // No overwriting 'students' key to preserve user data
  }

  // --- Helpers ---
  _get(key) {
    return JSON.parse(localStorage.getItem(key) || '[]');
  }

  _set(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
  }

  // --- Auth & Users ---

  // Combines new 'students' array with legacy 'users' struct
  getAllUsers() {
    const legacyUsers = this._get(DB_KEYS.USERS);
    const students = this._get('students'); // User's custom key
    return [...legacyUsers, ...students.map(s => ({
      ...s,
      role: 'student',
      id: s.cif,
      username: s.name
    }))];
  }

  loginByCIF(cifInput) {
    const allUsers = this.getAllUsers();
    // Case insensitive
    const user = allUsers.find(u => u.cif && u.cif.toString().toUpperCase() === cifInput.toString().toUpperCase());

    if (user) {
      const session = { ...user, token: Date.now() };
      localStorage.setItem(DB_KEYS.SESSION, JSON.stringify(session));
      return session;
    }
    return null;
  }

  // Alias for backward compatibility if user code calls .login()
  login(cif) {
    return this.loginByCIF(cif);
  }

  registerStudent(formData) {
    // --- USER'S SAFE IMPL ---
    if (!formData) throw new Error("Datos no recibidos");

    const newStudent = {
      cif: (formData.cif || "").toString().trim(),
      name: (formData.name || "").toUpperCase().trim(),
      faculty: (formData.faculty || "").toUpperCase().trim(),
      career: (formData.career || "").toUpperCase().trim(),
      sex: formData.sex || "Hombre",
      registrationDate: new Date().toISOString(),
      role: 'student' // Ensure role is present
    };

    const students = this._get('students'); // Use the 'students' key the user set up

    if (students.some(s => s.cif === newStudent.cif)) {
      throw new Error("Este CIF ya está registrado");
    }

    students.push(newStudent);
    localStorage.setItem('students', JSON.stringify(students));

    // Auto login
    const session = { ...newStudent, token: Date.now() };
    localStorage.setItem(DB_KEYS.SESSION, JSON.stringify(session));

    return { success: true, student: newStudent };
  }

  logout() {
    localStorage.removeItem(DB_KEYS.SESSION);
  }

  getCurrentUser() {
    return JSON.parse(localStorage.getItem(DB_KEYS.SESSION));
  }

  // --- Rooms ---
  getRooms() {
    return this._get(DB_KEYS.ROOMS);
  }

  toggleRoomAvailability(roomId, userId) {
    const rooms = this._get(DB_KEYS.ROOMS);
    const index = rooms.findIndex(r => r.id === roomId);
    if (index !== -1) {
      rooms[index].available = !rooms[index].available;

      // Log usage
      if (!rooms[index].available) {
        this.logAccess(userId, 'ROOM_USE', { roomId, roomName: rooms[index].name });
      }

      this._set(DB_KEYS.ROOMS, rooms);
      return rooms[index];
    }
    return null;
  }

  // --- Logs & Stats ---
  logAccess(userId, action, details) {
    const logs = this._get(DB_KEYS.LOGS);
    const newLog = {
      id: Date.now(),
      userId,
      action,
      timestamp: new Date().toISOString(),
      details
    };
    logs.unshift(newLog);
    this._set(DB_KEYS.LOGS, logs);
    return newLog;
  }

  getRoomStats() {
    const logs = this._get(DB_KEYS.LOGS);
    const rooms = this._get(DB_KEYS.ROOMS);
    const stats = {};
    rooms.forEach(r => stats[r.name] = 0);

    logs.forEach(log => {
      if (log.action === 'ROOM_USE' && log.details?.roomName) {
        if (stats[log.details.roomName] !== undefined) {
          stats[log.details.roomName]++;
        } else {
          stats[log.details.roomName] = 1;
        }
      }
    });

    return Object.entries(stats).map(([name, count]) => ({ name, count }));
  }

  // --- Surveys ---
  submitSurvey(surveyData) {
    const surveys = this._get(DB_KEYS.SURVEYS);
    surveys.push({
      id: Date.now(),
      timestamp: new Date().toISOString(),
      ...surveyData
    });
    this._set(DB_KEYS.SURVEYS, surveys);
  }

  getSurveys() {
    return this._get(DB_KEYS.SURVEYS).reverse();
  }

  // Helper for user code compat
  getStudents() {
    return this._get('students');
  }
}

export const db = new LibraryDatabase();