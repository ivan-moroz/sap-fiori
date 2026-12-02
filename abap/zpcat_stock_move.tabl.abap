@EndUserText.label : 'Product Stock Movement'
@AbapCatalog.enhancement.category : #NOT_EXTENSIBLE
@AbapCatalog.tableCategory : #TRANSPARENT
@AbapCatalog.deliveryClass : #A
@AbapCatalog.dataMaintenance : #RESTRICTED
define table zpcat_stock_move {
  key client          : abap.clnt not null;
  key movement_uuid   : sysuuid_x16 not null;
      product_uuid    : sysuuid_x16 not null;
      quantity        : abap.dec(15,3) not null;
      reference       : abap.char(80);
      created_at      : timestampl;
      created_by      : abap.char(12);
}
