@EndUserText.label: 'Product Stock Movement - Interface'
@AccessControl.authorizationCheck: #CHECK
define root view entity ZI_PCatStockMove
  as select from zpcat_stock_move
{
  key movement_uuid as MovementUUID,
      product_uuid as ProductUUID,
      quantity as Quantity,
      reference as Reference,
      @Semantics.systemDateTime.createdAt: true
      created_at as CreatedAt,
      @Semantics.user.createdBy: true
      created_by as CreatedBy
}
