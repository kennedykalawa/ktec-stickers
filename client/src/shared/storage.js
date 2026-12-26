export const storage = {
  get(key, fallback = null) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw !== null ? raw : fallback;
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch {
      // Ignore storage quota errors
    }
  },
  remove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  },
  getSession(key, fallback = null) {
    try {
      const raw = window.sessionStorage.getItem(key);
      return raw !== null ? raw : fallback;
    } catch {
      return fallback;
    }
  },
  setSession(key, value) {
    try {
      window.sessionStorage.setItem(key, value);
    } catch {
      // Ignore
    }
  },
  removeSession(key) {
    try {
      window.sessionStorage.removeItem(key);
    } catch {
      // Ignore
    }
  },
};
