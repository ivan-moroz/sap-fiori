using { product.catalog as db } from '../db/schema';

@path: '/sap/opu/odata4/sap/zui_product_catalog_o4/srvd/sap/zui_product_catalog/0001'
service ProductCatalogService {
  entity Products as projection on db.Products;
}
