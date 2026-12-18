
/**
 * HCV MONITORING SYSTEM
 * API Adapter
 * Menghubungkan index.html dengan Cloudflare Worker.
 */
(function () {
  'use strict';

  const API_URL =
    'https://white-scene-14d0.capt-chemonk.workers.dev/';

  const TOKEN_KEY = 'hcv_api_token';

  /**
   * Mengirim permintaan ke Cloudflare Worker.
   */
  async function post(action, args) {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: action,
        args: Array.isArray(args) ? args : [],
        token: sessionStorage.getItem(TOKEN_KEY) || ''
      })
    });

    let payload;

    try {
      payload = await response.json();
    } catch (error) {
      throw new Error('Respons API bukan JSON yang valid.');
    }

    if (!response.ok || !payload || payload.success !== true) {
      throw new Error(
        payload && payload.message
          ? payload.message
          : 'Permintaan API gagal.'
      );
    }

    return payload.data;
  }

  /**
   * Kompatibilitas dengan google.script.run.
   */
  function createRunner(successHandler, failureHandler) {
    return new Proxy({}, {
      get: function (_target, property) {

        if (property === 'withSuccessHandler') {
          return function (callback) {
            return createRunner(callback, failureHandler);
          };
        }

        if (property === 'withFailureHandler') {
          return function (callback) {
            return createRunner(successHandler, callback);
          };
        }

        if (property === 'then') {
          return undefined;
        }

        return function (...args) {
          post(String(property), args)
            .then(function (data) {
              if (typeof successHandler === 'function') {
                successHandler(data);
              }
            })
            .catch(function (error) {
              if (typeof failureHandler === 'function') {
                failureHandler({
                  message: error.message
                });
              } else {
                console.error('[HCV API]', error);
              }
            });
        };
      }
    });
  }

  /**
   * Membuat google.script.run tersedia
   * untuk aplikasi yang berjalan di luar Apps Script.
   */
  window.google = window.google || {};
  window.google.script = window.google.script || {};

  window.google.script.run = createRunner(null, null);

  /**
   * Pengelolaan token sesi pengguna.
   */
  window.HCVApi = {
    call: post,

    setToken: function (token) {
      if (token) {
        sessionStorage.setItem(TOKEN_KEY, token);
      } else {
        sessionStorage.removeItem(TOKEN_KEY);
      }
    },

    getToken: function () {
      return sessionStorage.getItem(TOKEN_KEY) || '';
    },

    clearSession: function () {
      sessionStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem('currentUser');
      sessionStorage.removeItem('userDistrik');
      sessionStorage.removeItem('userRole');
    }
  };

})();
