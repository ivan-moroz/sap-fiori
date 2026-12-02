CLASS zbp_i_pcatstockmove DEFINITION PUBLIC ABSTRACT FINAL FOR BEHAVIOR OF zi_pcatstockmove.
ENDCLASS.

CLASS zbp_i_pcatstockmove IMPLEMENTATION.
ENDCLASS.

CLASS lhc_StockMovement DEFINITION INHERITING FROM cl_abap_behavior_handler.
  PRIVATE SECTION.
    METHODS get_global_authorizations FOR GLOBAL AUTHORIZATION
      IMPORTING REQUEST requested_authorizations FOR StockMovement RESULT result.
    METHODS validateStockMovement FOR VALIDATION
      IMPORTING keys FOR StockMovement~validateStockMovement.
ENDCLASS.

CLASS lhc_StockMovement IMPLEMENTATION.
  METHOD get_global_authorizations.
    IF requested_authorizations-%create = if_abap_behv=>mk-on.
      AUTHORITY-CHECK OBJECT 'ZPCAT' ID 'ACTVT' FIELD '01'.
      result-%create = COND #( WHEN sy-subrc = 0 THEN if_abap_behv=>auth-allowed
                               ELSE if_abap_behv=>auth-unauthorized ).
    ENDIF.
  ENDMETHOD.

  METHOD validateStockMovement.
    READ ENTITIES OF zi_pcatstockmove IN LOCAL MODE
      ENTITY StockMovement FIELDS ( ProductUUID Quantity )
      WITH CORRESPONDING #( keys ) RESULT DATA(movements).

    LOOP AT movements INTO DATA(movement).
      IF movement-ProductUUID IS INITIAL.
        APPEND VALUE #( %tky = movement-%tky
          %msg = new_message_with_text( severity = if_abap_behv_message=>severity-error
                                        text = 'Product is required for a stock receipt.' ) )
          TO reported-StockMovement.
        CONTINUE.
      ENDIF.

      IF movement-Quantity = 0.
        APPEND VALUE #( %tky = movement-%tky
          %msg = new_message_with_text( severity = if_abap_behv_message=>severity-error
                                        text = 'Stock movement quantity must not be zero.' ) )
          TO reported-StockMovement.
      ENDIF.

      IF movement-Quantity < 0.
        SELECT SUM( quantity )
          FROM zpcat_stock_move
          WHERE product_uuid = @movement-ProductUUID
          INTO @DATA(stock_balance).
        IF stock_balance + movement-Quantity < 0.
          APPEND VALUE #( %tky = movement-%tky
            %msg = new_message_with_text( severity = if_abap_behv_message=>severity-error
                                          text = 'Insufficient stock for this issue.' ) )
            TO reported-StockMovement.
        ENDIF.
      ENDIF.

      SELECT SINGLE product_uuid
        FROM zpcat_product
        WHERE product_uuid = @movement-ProductUUID
        INTO @DATA(product_uuid).
      IF sy-subrc <> 0.
        APPEND VALUE #( %tky = movement-%tky
          %msg = new_message_with_text( severity = if_abap_behv_message=>severity-error
                                        text = 'The selected product does not exist.' ) )
          TO reported-StockMovement.
      ENDIF.
    ENDLOOP.
  ENDMETHOD.
ENDCLASS.
