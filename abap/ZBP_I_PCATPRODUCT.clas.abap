CLASS zbp_i_pcatproduct DEFINITION PUBLIC ABSTRACT FINAL FOR BEHAVIOR OF zi_pcatproduct.
ENDCLASS.

CLASS zbp_i_pcatproduct IMPLEMENTATION.
ENDCLASS.

CLASS lhc_Product DEFINITION INHERITING FROM cl_abap_behavior_handler.
  PRIVATE SECTION.
    METHODS get_global_authorizations FOR GLOBAL AUTHORIZATION
      IMPORTING REQUEST requested_authorizations FOR Product RESULT result.
    METHODS generateProductID FOR DETERMINE ON MODIFY
      IMPORTING keys FOR Product~generateProductID.
    METHODS validateProduct FOR VALIDATION
      IMPORTING keys FOR Product~validateProduct.
    METHODS validateNoStockHistory FOR VALIDATION
      IMPORTING keys FOR Product~validateNoStockHistory.
ENDCLASS.

CLASS lhc_Product IMPLEMENTATION.
  METHOD get_global_authorizations.
    IF requested_authorizations-%create = if_abap_behv=>mk-on.
      AUTHORITY-CHECK OBJECT 'ZPCAT' ID 'ACTVT' FIELD '01'.
      result-%create = COND #( WHEN sy-subrc = 0 THEN if_abap_behv=>auth-allowed
                               ELSE if_abap_behv=>auth-unauthorized ).
    ENDIF.
    IF requested_authorizations-%delete = if_abap_behv=>mk-on.
      AUTHORITY-CHECK OBJECT 'ZPCAT' ID 'ACTVT' FIELD '06'.
      result-%delete = COND #( WHEN sy-subrc = 0 THEN if_abap_behv=>auth-allowed
                               ELSE if_abap_behv=>auth-unauthorized ).
    ENDIF.
  ENDMETHOD.

  METHOD generateProductID.
    READ ENTITIES OF zi_pcatproduct IN LOCAL MODE
      ENTITY Product FIELDS ( ProductID )
      WITH CORRESPONDING #( keys ) RESULT DATA(products).

    LOOP AT products INTO DATA(product) WHERE ProductID IS INITIAL.
      DATA(uuid) = cl_system_uuid=>create_uuid_c32_static( ).
      DATA(product_id) = |PRD-{ uuid+0(16) }|.

      MODIFY ENTITIES OF zi_pcatproduct IN LOCAL MODE
        ENTITY Product UPDATE FIELDS ( ProductID )
        WITH VALUE #( ( %tky = product-%tky ProductID = product_id ) )
        FAILED DATA(update_failed)
        REPORTED DATA(update_reported).
    ENDLOOP.
  ENDMETHOD.

  METHOD validateProduct.
    READ ENTITIES OF zi_pcatproduct IN LOCAL MODE
      ENTITY Product FIELDS ( ProductID ProductName Category Price CurrencyCode )
      WITH CORRESPONDING #( keys ) RESULT DATA(products).

    LOOP AT products INTO DATA(product).
      IF product-ProductID IS INITIAL OR product-ProductName IS INITIAL OR product-Category IS INITIAL.
        APPEND VALUE #( %tky = product-%tky
          %msg = new_message_with_text( severity = if_abap_behv_message=>severity-error
                                        text = 'Product ID, name and category are required.' ) )
          TO reported-Product.
      ENDIF.
      IF product-Price <= 0.
        APPEND VALUE #( %tky = product-%tky
          %msg = new_message_with_text( severity = if_abap_behv_message=>severity-error
                                        text = 'Price must be greater than zero.' ) )
          TO reported-Product.
      ENDIF.
      IF strlen( product-CurrencyCode ) <> 3.
        APPEND VALUE #( %tky = product-%tky
          %msg = new_message_with_text( severity = if_abap_behv_message=>severity-error
                                        text = 'Currency must be an ISO currency code.' ) )
          TO reported-Product.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.

  METHOD validateNoStockHistory.
    LOOP AT keys INTO DATA(key).
      SELECT SINGLE movement_uuid
        FROM zpcat_stock_move
        WHERE product_uuid = @key-ProductUUID
        INTO @DATA(movement_uuid).

      IF sy-subrc = 0.
        APPEND VALUE #( %tky = key-%tky
          %msg = new_message_with_text( severity = if_abap_behv_message=>severity-error
                                        text = 'Products with stock movement history cannot be deleted.' ) )
          TO reported-Product.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.
ENDCLASS.
