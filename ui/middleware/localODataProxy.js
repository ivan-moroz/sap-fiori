const http = require('node:http');

module.exports = function ({ log }) {
  return function (request, response, next) {
    if (request.method === 'GET' && request.path === '/') {
      response.redirect(302, '/index.html');
      return;
    }

    if (!request.originalUrl || !request.originalUrl.startsWith('/sap/opu/odata4/')) {
      next();
      return;
    }

    const upstream = http.request({
      hostname: '127.0.0.1',
      port: 4004,
      method: request.method,
      path: request.originalUrl,
      headers: { ...request.headers, host: '127.0.0.1:4004' }
    }, (upstreamResponse) => {
      response.status(upstreamResponse.statusCode || 502);
      for (const [name, value] of Object.entries(upstreamResponse.headers)) {
        if (value !== undefined) response.setHeader(name, value);
      }
      upstreamResponse.pipe(response);
    });

    upstream.on('error', (error) => {
      log.error(`Local OData backend request failed: ${error.message}`);
      if (response.headersSent) {
        response.destroy(error);
        return;
      }
      response.status(502).json({
        error: {
          code: 'LOCAL_BACKEND_UNAVAILABLE',
          message: 'The local OData backend is unavailable. Start it on port 4004.'
        }
      });
    });

    request.pipe(upstream);
  };
};
