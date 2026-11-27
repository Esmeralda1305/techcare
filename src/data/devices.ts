import type { DeviceType } from '../lib/types.ts';

export const DEVICE_LABELS: Record<DeviceType, string> = {
  celular: 'Celular',
  computadora: 'Computadora',
  tablet: 'Tablet',
};

export const OTHER = 'Otra / no la sé';

export const CATALOG: Record<DeviceType, Record<string, string[]>> = {
  celular: {
    Samsung: ['Galaxy A15', 'Galaxy A35', 'Galaxy A55', 'Galaxy S23', 'Galaxy S24'],
    Apple: ['iPhone 12', 'iPhone 13', 'iPhone 14', 'iPhone 15', 'iPhone 16'],
    Motorola: ['Moto G24', 'Moto G54', 'Moto G84', 'Edge 40', 'Edge 50'],
    Xiaomi: ['Redmi 13', 'Redmi Note 13', 'Poco X6', 'Xiaomi 13', 'Xiaomi 14'],
    OPPO: ['A58', 'A79', 'Reno 10', 'Reno 11'],
    Honor: ['X6', 'X8', 'Honor 90', 'Magic6 Lite'],
  },
  computadora: {
    HP: ['Pavilion', 'Envy', 'Victus', 'ProBook', 'HP 15'],
    Dell: ['Inspiron', 'XPS', 'Latitude', 'Vostro', 'G15'],
    Lenovo: ['IdeaPad', 'ThinkPad', 'Legion', 'Yoga', 'LOQ'],
    Asus: ['VivoBook', 'ZenBook', 'TUF Gaming', 'ROG Strix'],
    Acer: ['Aspire', 'Swift', 'Nitro', 'Predator'],
    Apple: ['MacBook Air', 'MacBook Pro', 'iMac', 'Mac mini'],
    'PC armada': ['PC de escritorio'],
  },
  tablet: {
    Apple: ['iPad', 'iPad mini', 'iPad Air', 'iPad Pro'],
    Samsung: ['Galaxy Tab A9', 'Galaxy Tab S6 Lite', 'Galaxy Tab S9'],
    Lenovo: ['Tab M9', 'Tab M11', 'Tab P12'],
    Xiaomi: ['Redmi Pad SE', 'Xiaomi Pad 6'],
    Amazon: ['Fire 7', 'Fire HD 8', 'Fire HD 10'],
    Huawei: ['MatePad SE', 'MatePad 11'],
  },
};
