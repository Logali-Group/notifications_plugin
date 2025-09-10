import ComboBox from 'sap/m/ComboBox';
import Input from 'sap/m/Input';
import Select from 'sap/m/Select';
import TextArea from 'sap/m/TextArea';
import { ValueState } from 'sap/ui/core/library';
import SimpleForm from 'sap/ui/layout/form/SimpleForm';

/**
 * @namespace com.logaligroup.notifications
 */

export default class SimpleFormValidator {

    private isValid : boolean;

    constructor () {
        this.isValid = true;
    }

    public validate (simpleForm : SimpleForm) : boolean {
        this.validateForm(simpleForm);
        return this.isValid;
    } 

    private validateForm(oForm: SimpleForm): void {

        const aControls = oForm.getContent();

        aControls.forEach(control => {

            if (this.isValidatable(control)) {

                const value = this.getControlValue(control);
                
                if (!value) {

                    (control as Input | TextArea | ComboBox | Select ).setValueState(ValueState.Error);
                    (control as Input | TextArea | ComboBox | Select ).setValueStateText("Este campo es obligatorio");
                    this.isValid = false;

                } else {
                    (control as Input | TextArea | ComboBox | Select ).setValueState(ValueState.None);
                }
            }
        });
    }

    private isValidatable(control: any): boolean {
        return control instanceof Input ||
               control instanceof TextArea ||
               control instanceof ComboBox ||
               control instanceof Select;
    }

    private getControlValue(control: any): string | number | null {
        if (control instanceof Input || control instanceof TextArea ) {
            return control.getValue();
        } else if (control instanceof ComboBox || control instanceof Select) {
            return control.getSelectedKey();
        }
        return null;
    }
}