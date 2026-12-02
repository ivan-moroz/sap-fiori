sap.ui.define([
  "sap/ui/core/UIComponent",
  "sap/ui/model/odata/v4/ODataModel"
], function (UIComponent, ODataModel) {
  "use strict";

  return UIComponent.extend("product.catalog.Component", {
    metadata: { manifest: "json" },

    init: function () {
      UIComponent.prototype.init.apply(this, arguments);
      const config = window.PRODUCT_CATALOG_CONFIG || {};
      const serviceUrl = config.serviceUrl || "/sap/opu/odata4/sap/zui_product_catalog_o4/srvd/sap/zui_product_catalog/0001/";
      this.setModel(new ODataModel({
        serviceUrl: serviceUrl,
        synchronizationMode: "None",
        operationMode: "Server",
        autoExpandSelect: true,
        earlyRequests: true,
        groupId: "$auto",
        updateGroupId: "$auto"
      }));
      this.getRouter().initialize();
    }
  });
});
