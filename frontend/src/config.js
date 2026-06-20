const BACKEND_URL = process.env.REACT_APP_BACKEND_URL || 
  (typeof window !== 'undefined' && window.location.hostname !== 'localhost' 
    ? '' 
    : 'http://localhost:3002');

export default BACKEND_URL;
