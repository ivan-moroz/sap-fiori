const cds = require('@sap/cds');

module.exports = cds.service.impl(function () {
  const { Products } = this.entities;

  this.before('CREATE', Products, async (request) => {
    const product = request.data;
    const required = ['ProductName', 'Category', 'CurrencyCode'];
    const missing = required.filter((field) => !String(product[field] ?? '').trim());

    if (missing.length) {
      return request.reject(400, `Required fields are missing: ${missing.join(', ')}`);
    }
    if (String(product.ProductName).length > 80 || String(product.Category).length > 40) {
      return request.reject(400, 'Product name or category exceeds the allowed length.');
    }
    if (product.Description != null && String(product.Description).length > 255) {
      return request.reject(400, 'Description must not exceed 255 characters.');
    }
    if (!Number.isFinite(Number(product.Price)) || Number(product.Price) <= 0) {
      return request.reject(400, 'Price must be a number greater than zero.');
    }
    if (!/^[A-Za-z]{3}$/.test(String(product.CurrencyCode))) {
      return request.reject(400, 'Currency must be a three-letter ISO currency code.');
    }

    let productID;
    let duplicate;
    do {
      productID = `PRD-${cds.utils.uuid().replace(/-/g, '').slice(0, 16).toUpperCase()}`;
      duplicate = await SELECT.one.from(Products).where({ ProductID: productID });
    } while (duplicate);

    const timestamp = new Date().toISOString();
    product.ProductUUID ||= cds.utils.uuid();
    product.ProductID = productID;
    product.CurrencyCode = String(product.CurrencyCode).toUpperCase();
    product.CreatedAt = timestamp;
    product.CreatedBy = 'LOCALDEV';
    product.LastChangedAt = timestamp;
    product.LocalLastChangedAt = timestamp;
  });
});
