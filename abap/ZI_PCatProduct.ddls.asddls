@EndUserText.label: 'Product Catalog - Interface'
@AccessControl.authorizationCheck: #CHECK
define root view entity ZI_PCatProduct
  as select from zpcat_product
  association [0..1] to ZI_PCatStockBalance as _StockBalance
    on $projection.ProductUUID = _StockBalance.ProductUUID
{
  key product_uuid as ProductUUID,
      product_id as ProductID,
      product_name as ProductName,
      category as Category,
      description as Description,
      @Semantics.amount.currencyCode: 'CurrencyCode'
      price as Price,
      @Semantics.currencyCode: true
      currency_code as CurrencyCode,
      @Semantics.systemDateTime.createdAt: true
      created_at as CreatedAt,
      @Semantics.user.createdBy: true
      created_by as CreatedBy,
      @Semantics.systemDateTime.lastChangedAt: true
      last_changed_at as LastChangedAt,
      @Semantics.systemDateTime.localInstanceLastChangedAt: true
      local_last_changed_at as LocalLastChangedAt,
      _StockBalance.StockQuantity as StockQuantity
}
