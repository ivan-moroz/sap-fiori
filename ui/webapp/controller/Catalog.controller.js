sap.ui.define([
  "sap/ui/core/mvc/Controller",
  "sap/ui/core/Fragment",
  "sap/ui/model/Filter",
  "sap/ui/model/FilterOperator",
  "sap/m/MessageBox",
  "sap/m/MessageToast"
], function (Controller, Fragment, Filter, FilterOperator, MessageBox, MessageToast) {
  "use strict";

  return Controller.extend("product.catalog.controller.Catalog", {
    onInit: function () {
      // Router-created target views do not consistently inherit the component's default model.
      const oDataModel = this.getOwnerComponent().getModel();
      if (oDataModel) {
        this.getView().setModel(oDataModel);
      }
      this._searchText = "";
    },

    onExit: function () {
      if (this._addDialog) {
        this._addDialog.destroy();
        this._addDialog = null;
      }
    },

    onSearch: function (event) {
      this._searchText = (event.getParameter("newValue") || event.getParameter("query") || "").trim();
      const binding = this.byId("products").getBinding("items");
      if (!binding) return;
      const filters = this._searchText ? [new Filter({
        filters: [
          new Filter("ProductID", FilterOperator.Contains, this._searchText),
          new Filter("ProductName", FilterOperator.Contains, this._searchText),
          new Filter("Category", FilterOperator.Contains, this._searchText)
        ],
        and: false
      })] : [];
      binding.filter(filters);
    },

    onAdd: async function () {
      try {
        if (!this._addDialog) {
          this._addDialog = await Fragment.load({
            id: this.getView().getId(),
            name: "product.catalog.view.AddProduct",
            controller: this
          });
          this.getView().addDependent(this._addDialog);
        }
        this._addDialog.open();
      } catch (error) {
        MessageBox.error(this._message(error));
      }
    },

    onSave: async function () {
      const value = (id) => this.byId(id).getValue().trim();
      const name = value("productName");
      const category = value("category");
      const priceText = value("price");
      const currency = value("currency").toUpperCase();
      const price = Number(priceText);

      if (!name || !category || !priceText || !currency) {
        MessageBox.warning(this._text("requiredFields"));
        return;
      }
      if (!Number.isFinite(price) || price <= 0) {
        MessageBox.warning(this._text("invalidPrice"));
        return;
      }
      if (!/^[A-Z]{3}$/.test(currency)) {
        MessageBox.warning(this._text("invalidCurrency"));
        return;
      }

      const table = this.byId("products");
      table.setBusy(true);
      try {
        const list = this.getView().getModel().bindList("/Products", null, null, null, { $$updateGroupId: "catalogChanges" });
        const context = list.create({
          ProductName: name,
          Category: category,
          Description: value("description"),
          Price: price,
          CurrencyCode: currency
        });
        await this.getView().getModel().submitBatch("catalogChanges");
        await context.created();
        this._addDialog.close();
        ["productName", "category", "description", "price"].forEach((field) => this.byId(field).setValue(""));
        this.byId("currency").setValue("USD");
        this.byId("products").getBinding("items").refresh();
        MessageToast.show(this._text("productAdded"));
      } catch (error) {
        MessageBox.error(this._message(error));
      } finally {
        table.setBusy(false);
      }
    },

    onCancel: function () {
      this._addDialog.close();
    },

    onDelete: function (event) {
      const context = event.getSource().getBindingContext();
      const name = context.getProperty("ProductName");
      MessageBox.confirm(this._text("confirmDelete", [name]), {
        actions: [MessageBox.Action.DELETE, MessageBox.Action.CANCEL],
        emphasizedAction: MessageBox.Action.DELETE,
        onClose: async (action) => {
          if (action !== MessageBox.Action.DELETE) return;
          const table = this.byId("products");
          table.setBusy(true);
          try {
            const deletion = context.delete("catalogChanges");
            await this.getView().getModel().submitBatch("catalogChanges");
            await deletion;
            MessageToast.show(this._text("productDeleted"));
          } catch (error) {
            MessageBox.error(this._message(error));
          } finally {
            table.setBusy(false);
          }
        }
      });
    },

    onSignIn: function () {
      const config = window.PRODUCT_CATALOG_CONFIG || {};
      window.location.assign(config.loginUrl || config.serviceUrl || window.location.href);
    },

    onRegister: function () {
      const config = window.PRODUCT_CATALOG_CONFIG || {};
      if (config.registerUrl) {
        window.location.assign(config.registerUrl);
      } else {
        MessageBox.information(this._text("registrationManaged"));
      }
    },

    _text: function (key, args) {
      return this.getView().getModel("i18n").getResourceBundle().getText(key, args);
    },

    _message: function (error) {
      if (error && error.message) return error.message;
      if (typeof error === "string" && error) {
        try {
          const parsed = JSON.parse(error);
          return parsed.error && parsed.error.message && (parsed.error.message.value || parsed.error.message) || error;
        } catch (_) { return error; }
      }
      return this._text("genericError");
    }
  });
});
