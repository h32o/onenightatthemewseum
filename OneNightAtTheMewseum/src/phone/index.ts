import { PhoneApp } from './phoneGui/PhoneApp';
import { apps } from './minijeux/registry';

export { phoneInfo } from './phoneGui/phoneInfo';

export function createPhone(overlay: HTMLElement) {
  return new PhoneApp(apps, overlay);
}