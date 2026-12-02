namespace product.catalog;

entity Products {
  key ProductUUID       : UUID;
      @Core.Computed: true
      ProductID         : String(20) not null;
      ProductName       : String(80) not null;
      Category          : String(40) not null;
      Description       : String(255);
      Price             : Decimal(15, 2) not null;
      CurrencyCode      : String(3) not null;
      CreatedAt         : Timestamp;
      CreatedBy         : String(12);
      LastChangedAt     : Timestamp;
      LocalLastChangedAt: Timestamp;
      virtual StockQuantity : Decimal(15, 3);
}

entity StockMovements {
  key MovementUUID : UUID;
      ProductUUID   : UUID not null;
      Quantity      : Decimal(15, 3) not null;
      Reference     : String(80);
      CreatedAt     : Timestamp;
      CreatedBy     : String(12);
}
