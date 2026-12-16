const API_BASE = import.meta.env.VITE_API_URL || '/api';

export function getStoredToken() {
  return sessionStorage.getItem('amanahpay_token') || sessionStorage.getItem('amanahzis_token') || '';
}

export function setStoredToken(token) {
  if (token) {
    sessionStorage.setItem('amanahpay_token', token);
    sessionStorage.removeItem('amanahzis_token');
  } else {
    sessionStorage.removeItem('amanahpay_token');
    sessionStorage.removeItem('amanahzis_token');
  }
}

async function request(path, options = {}) {
  const token = getStoredToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (options.rawResponse) {
    if (!response.ok) {
      let errMsg = 'Permintaan gagal.';
      try {
        const json = await response.json();
        errMsg = json.error || errMsg;
      } catch {
        // ignore
      }
      throw new Error(errMsg);
    }
    return response;
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Terjadi kesalahan (${response.status})`);
  }
  return data;
}

export const api = {
  get: (path) => request(path, { method: 'GET' }),
  post: (path, body) =>
    request(path, {
      method: 'POST',
      body: body instanceof FormData ? body : JSON.stringify(body),
    }),
  put: (path, body) =>
    request(path, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  patch: (path, body) =>
    request(path, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  downloadBlob: async (path, filename) => {
    const res = await request(path, { method: 'GET', rawResponse: true });
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
};
