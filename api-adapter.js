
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
  args = Array.isArray(args) ? args : [];

  let apiAction = action;
  let params = {};

  switch (action) {

    case 'checkLogin':
      apiAction = 'login';
      params = {
        username: args[0],
        password: args[1]
      };
      break;

    case 'getAvailableUpdateYears':
      params = {};
      break;

    case 'getDashboardData':
      params = {};
      break;

    case 'getFilteredDashboardData':
      params = {
        tahunFilter: args[0]
      };
      break;

    case 'getKpiData':
      params = {
        tahunFilter: args[0]
      };
      break;

    case 'getPetaNKT':
      params = {
        identifier: args[0]
      };
      break;

    case 'getSpecificData':
      params = {
        ssId: args[0],
        sheetName: args[1],
        uniqueName: args[2]
      };
      break;

    case 'getLaporanKepatuhanTahunan':
      params = {
        tahunFilter: args[0]
      };
      break;

    case 'exportKpiSummaryCsv':
      params = {
        tahunFilter: args[0]
      };
      break;

    case 'saveDashboardSnapshot':
      params = {};
      break;

    default:
      params = {};
  }

  params.token = sessionStorage.getItem(TOKEN_KEY) || '';

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      action: apiAction,
      params: params
    })
  });

  const textResponse = await response.text();

  let payload;

  try {
    payload = JSON.parse(textResponse);
  } catch (error) {
    console.error('[HCV API] Respons bukan JSON:', textResponse);

    throw new Error(
      'Respons API bukan JSON. Periksa deployment Google Apps Script.'
    );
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
