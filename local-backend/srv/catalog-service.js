const cds = require('@sap/cds');

module.exports = cds.service.impl(function () {
  const { Products, StockMovements } = this.entities;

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

  this.after('READ', Products, async (result) => {
    const products = Array.isArray(result) ? result : result ? [result] : [];
    const productUUIDs = products.map((product) => product.ProductUUID).filter(Boolean);
    if (!productUUIDs.length) return;

    const balances = await SELECT.from(StockMovements)
      .columns('ProductUUID', { func: 'sum', args: [{ ref: ['Quantity'] }], as: 'StockQuantity' })
      .where({ ProductUUID: { in: productUUIDs } })
      .groupBy('ProductUUID');
    const balanceByProduct = new Map(balances.map((balance) => [balance.ProductUUID, balance.StockQuantity]));

    products.forEach((product) => {
      product.StockQuantity = balanceByProduct.get(product.ProductUUID) ?? 0;
    });
  });

  this.before('CREATE', StockMovements, async (request) => {
    const movement = request.data;
    const quantity = Number(movement.Quantity);

    if (!movement.ProductUUID) return request.reject(400, 'Product is required.');
    if (!Number.isFinite(quantity) || quantity === 0) {
      return request.reject(400, 'Stock movement quantity must not be zero.');
    }
    if (movement.Reference != null && String(movement.Reference).length > 80) {
      return request.reject(400, 'Reference must not exceed 80 characters.');
    }

    const product = await SELECT.one.from(Products).where({ ProductUUID: movement.ProductUUID });
    if (!product) return request.reject(404, 'The selected product does not exist.');

    if (quantity < 0) {
      const balance = await SELECT.one.from(StockMovements)
        .columns({ func: 'sum', args: [{ ref: ['Quantity'] }], as: 'StockQuantity' })
        .where({ ProductUUID: movement.ProductUUID });
      if (Number(balance?.StockQuantity ?? 0) + quantity < 0) {
        return request.reject(409, 'Insufficient stock for this issue.');
      }
    }

    movement.MovementUUID ||= cds.utils.uuid();
    movement.Quantity = quantity;
    movement.Reference = movement.Reference?.trim() || null;
    movement.CreatedAt = new Date().toISOString();
    movement.CreatedBy = 'LOCALDEV';
  });

  this.before(['UPDATE', 'DELETE'], StockMovements, (request) => {
    return request.reject(405, 'Stock movements are immutable. Record a new receipt or issue to change stock.');
  });

  this.before('DELETE', Products, async (request) => {
    const productUUID = request.data.ProductUUID || request.params?.[0]?.ProductUUID;
    if (!productUUID) return;
    const movement = await SELECT.one.from(StockMovements).where({ ProductUUID: productUUID });
    if (movement) return request.reject(409, 'Products with stock movement history cannot be deleted.');
  });
});
