import { IS_EN, registerTranslations } from '../i18n'
import { PRODUCTS_EN, UI_EN } from './en'

// Importé avant ../i18n/install : le dictionnaire de la page doit être en
// place avant le premier passage de traduction sur le HTML statique.
if (IS_EN) {
  registerTranslations(UI_EN)
  registerTranslations(PRODUCTS_EN)
}
