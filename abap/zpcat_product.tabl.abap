@EndUserText.label : 'Product Catalog Item'
@AbapCatalog.enhancement.category : #NOT_EXTENSIBLE
@AbapCatalog.tableCategory : #TRANSPARENT
@AbapCatalog.deliveryClass : #A
@AbapCatalog.dataMaintenance : #RESTRICTED
define table zpcat_product {
  key client          : abap.clnt not null;
  key product_uuid    : sysuuid_x16 not null;
  product_id          : abap.char(20) not null;
  product_name        : abap.char(80) not null;
  category            : abap.char(40) not null;
  description         : abap.char(255);
  price               : abap.curr(15,2) not null;
  currency_code       : abap.cuky not null;
  created_at          : timestampl;
  created_by          : abap.char(12);
  last_changed_at     : timestampl;
  local_last_changed_at : timestampl;
}
