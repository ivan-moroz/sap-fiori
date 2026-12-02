@EndUserText.label: 'Product Stock Movement'
@AccessControl.authorizationCheck: #CHECK
@Metadata.allowExtensions: true
define root view entity ZC_PCatStockMove
  provider contract transactional_query
  as projection on ZI_PCatStockMove
{
  key MovementUUID,
      ProductUUID,
      Quantity,
      Reference,
      CreatedAt,
      CreatedBy
}
