import BaseComponent from "sap/ui/core/UIComponent";
import ODataModel from "sap/ui/model/odata/v4/ODataModel";
import JSONModel from "sap/ui/model/json/JSONModel";
import Fragment from "sap/ui/core/Fragment";
import SimpleFormValidator from "./libs/SimpleFormValidator";
import SimpleForm from "sap/ui/layout/form/SimpleForm";
import ResourceBundle from "sap/base/i18n/ResourceBundle";
import ResourceModel from "sap/ui/model/resource/ResourceModel";
import MessageToast from "sap/m/MessageToast";
import ODataListBinding from "sap/ui/model/odata/v4/ODataListBinding";
import Dialog from "sap/m/Dialog";
import Button from "sap/m/Button";
import Item from "sap/ushell/services/Extension/Item";

/**
 * @namespace com.logaligroup.notifications
 */
export default class Component extends BaseComponent {

    _oDialog: Dialog;

	public static metadata = {
		manifest: "json",
        interfaces: [
            "sap.ui.core.IAsyncContentCreation"
        ]
	};

	public async init() : Promise<void> {

		super.init();

		this.loadFormModel();

        let $this = this;

        sap.ui.require(["sap/ushell/Container"], async function (Container : any) {

            const extensionService = await Container.getServiceAsync("Extension");
            try {                 
            
            let item = await extensionService.createHeaderItem(
                    {
                        icon: "sap-icon://notification-2",
                        tooltip: "Create Notifications",
                        press: $this.onOpenDialog.bind($this)
                    }
                ) as Item;

            item.showOnHome();
            item.showForAllApps();

            } catch (error) {
                console.log(error);
                console.log("Failed to add custom header button:");
            }
        });
	}

    public async onOpenDialog(): Promise<void> {


        this.cleanModel();

        if (!this._oDialog) {

            const oFragment = await Fragment.load({
                id: this.getId(),
                name: "com.logaligroup.notifications.view.NotificationForm",
                controller: this
            });

             const oDialogContent = Array.isArray(oFragment) ? oFragment : [oFragment];

            this._oDialog = new Dialog({
                title: "{i18n>formTitle}",
                content: oDialogContent,
                beginButton: new Button({
                    type: "Emphasized",
                    text: "{i18n>send}",
                    press: this.onSendPress.bind(this)
                }),
                endButton: new Button({
                    text: "{i18n>cancel}",
                    press: () => this._oDialog.close()
                }),
                afterClose: () => {
                    this.cleanModel();
                }
            });

            this._oDialog.setModel(this.getModel("i18n"), "i18n");
            this._oDialog.setModel(this.getModel("form"), "form");
            this._oDialog.setModel(this.getModel());
        } 
        
        this._oDialog.open();
    }

    private loadFormModel(): void {
        const data = { 
            type_code: "", 
            title: "", 
            message: "" 
        };
        const model = new JSONModel(data);
        this.setModel(model, "form");
    }

	private cleanModel () : void {
		(this.getModel("form") as JSONModel).setData({
            type_code: "", 
            title: "", 
            message: "" 
		});
	}

    public async onSendPress(): Promise<void> {

        const simpleForm = Fragment.byId(this.getId(), "SimpleForm") as SimpleForm;
        const validator = new SimpleFormValidator();
        const resourceModel = this.getModel("i18n") as ResourceModel;
        const resourceBundle = await resourceModel.getResourceBundle() as ResourceBundle;

        if (!validator.validate(simpleForm)) {
            MessageToast.show(resourceBundle.getText("validateError") || 'Por favor, complete los campos requeridos.');
        } else {
            const formModel = this.getModel("form") as JSONModel;
            const odataModel = this.getModel() as ODataModel;
            const listBinding = odataModel.bindList("/Notifications") as ODataListBinding;
            
            const oContext = listBinding.create(formModel.getData());
            await oContext.created();

            MessageToast.show(resourceBundle.getText("accept") || 'Notificación enviada correctamente.');
            this._oDialog.close();
			this.cleanModel();
        }
    }

}