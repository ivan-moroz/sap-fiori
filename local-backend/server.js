if (process.env.NODE_ENV !== 'production') {
  process.env.CDS_ENV ||= 'pg';
}

const cds = require('@sap/cds');

cds.on('bootstrap', (app) => {
  const allowedOrigins = new Set(
    (process.env.FRONTEND_ORIGIN || '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
  );

  app.use((request, response, next) => {
    const origin = request.headers.origin;
    if (origin && allowedOrigins.has(origin)) {
      response.setHeader('Access-Control-Allow-Origin', origin);
      response.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, PATCH, DELETE, OPTIONS');
      response.setHeader('Access-Control-Allow-Headers', request.headers['access-control-request-headers'] || 'Content-Type, X-CSRF-Token, If-Match, Prefer, OData-Version');
      response.setHeader('Access-Control-Expose-Headers', 'Content-Type, ETag, Location, OData-Version, SAP-Messages, X-CSRF-Token');
      response.setHeader('Vary', 'Origin');
    }

    if (request.method === 'OPTIONS') {
      if (!origin || !allowedOrigins.has(origin)) {
        response.sendStatus(403);
        return;
      }
      response.sendStatus(204);
      return;
    }
    next();
  });

  app.get('/health', (_request, response) => response.status(200).send('ok'));
});

cds.server({ port: process.env.PORT || 4004 }).catch((error) => {
  console.error('CAP server failed to start:', error);
  process.exit(1);
});
