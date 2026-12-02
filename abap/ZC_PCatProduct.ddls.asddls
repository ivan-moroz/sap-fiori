@EndUserText.label: 'Product Catalog'
@AccessControl.authorizationCheck: #CHECK
@Metadata.allowExtensions: true
define root view entity ZC_PCatProduct
  provider contract transactional_query
  as projection on ZI_PCatProduct
{
  key ProductUUID,
      ProductID,
      ProductName,
      Category,
      Description,
      Price,
      CurrencyCode,
      StockQuantity,
      CreatedAt,
      CreatedBy,
      LastChangedAt,
      LocalLastChangedAt
}
