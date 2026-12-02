@EndUserText.label: 'Product Stock Balance'
@AccessControl.authorizationCheck: #NOT_REQUIRED
define view entity ZI_PCatStockBalance
  as select from zpcat_stock_move
{
  key product_uuid as ProductUUID,
      sum( quantity ) as StockQuantity
}
group by product_uuid
