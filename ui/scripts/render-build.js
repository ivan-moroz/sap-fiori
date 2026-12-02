const fs = require('node:fs');
const path = require('node:path');

const backendUrl = process.env.CAP_SERVICE_URL;
if (!backendUrl) {
  throw new Error('CAP_SERVICE_URL must contain the public URL of the Render CAP web service.');
}

const normalizedBackendUrl = backendUrl.replace(/\/$/, '');
const serviceUrl = normalizedBackendUrl.includes('/sap/opu/odata4/')
  ? `${normalizedBackendUrl}/`
  : `${normalizedBackendUrl}/sap/opu/odata4/sap/zui_product_catalog_o4/srvd/sap/zui_product_catalog/0001/`;
const config = {
  serviceUrl,
  ui5ResourceUrl: 'https://ui5.sap.com/1.120.52/resources/',
  componentPreload: 'async',
  loginUrl: '',
  registerUrl: ''
};

fs.writeFileSync(
  path.join(__dirname, '..', 'dist', 'config.js'),
  `window.PRODUCT_CATALOG_CONFIG = ${JSON.stringify(config, null, 2)};\n`,
  'utf8'
);
