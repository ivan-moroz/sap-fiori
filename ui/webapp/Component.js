sap.ui.define([
  "sap/ui/core/UIComponent",
  "sap/ui/model/odata/v4/ODataModel",
  "sap/ui/model/resource/ResourceModel",
  "sap/ui/model/json/JSONModel"
], function (UIComponent, ODataModel, ResourceModel, JSONModel) {
  "use strict";

  return UIComponent.extend("product.catalog.Component", {
    metadata: { manifest: "json" },

    init: function () {
      UIComponent.prototype.init.apply(this, arguments);
      let language = navigator.language.toLowerCase().startsWith("uk") ? "uk" : "en";
      try {
        const savedLanguage = window.localStorage.getItem("productCatalogLanguage");
        if (savedLanguage === "uk" || savedLanguage === "en") language = savedLanguage;
      } catch (_) { /* Browser storage can be disabled. */ }
      this.setModel(new JSONModel({ language: language }), "app");
      this.setLanguage(language);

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
    },

    setLanguage: function (language) {
      if (language !== "uk" && language !== "en") return;
      this.setModel(new ResourceModel({
        bundleName: "product.catalog.i18n.i18n",
        bundleLocale: language,
        supportedLocales: ["", "uk"],
        fallbackLocale: ""
      }), "i18n");
      const appModel = this.getModel("app");
      if (appModel) appModel.setProperty("/language", language);
      try {
        window.localStorage.setItem("productCatalogLanguage", language);
      } catch (_) { /* Language selection remains active for the current session. */ }
    }
  });
});
