import type { CatalogDevice, Category, Platform } from '../sensitivity/types';

const device = (
  brand: string,
  platform: Platform,
  category: Category,
  model: string,
  screenInches: number,
  resolution: string,
  refreshRate: number,
  chipTier: number,
  aliases: string[] = [],
): CatalogDevice => ({ brand, platform, category, model, aliases, screenInches, resolution, refreshRate, chipTier });

/**
 * Curated starting catalog. Screen size / resolution / refresh rate are typical
 * values for each model and are editable from the admin dashboard, so the
 * catalog can be corrected without a deploy.
 */
export const DEVICE_CATALOG: CatalogDevice[] = [
  // Apple iPhone
  device('Apple iPhone', 'ios', 'phone', 'iPhone 12', 6.1, '1170x2532', 60, 3, ['iphone12']),
  device('Apple iPhone', 'ios', 'phone', 'iPhone 13', 6.1, '1170x2532', 60, 3, ['iphone13']),
  device('Apple iPhone', 'ios', 'phone', 'iPhone 14', 6.1, '1170x2532', 60, 3, ['iphone14']),
  device('Apple iPhone', 'ios', 'phone', 'iPhone 15', 6.1, '1179x2556', 60, 4, ['iphone15']),
  device('Apple iPhone', 'ios', 'phone', 'iPhone 16', 6.1, '1179x2556', 60, 4, ['iphone16']),
  device('Apple iPhone', 'ios', 'phone', 'iPhone 16 Pro', 6.3, '1206x2622', 120, 5, ['iphone16pro']),
  device('Apple iPhone', 'ios', 'phone', 'iPhone 16 Pro Max', 6.9, '1320x2868', 120, 5, ['iphone16promax']),
  device('Apple iPhone', 'ios', 'phone', 'iPhone 17', 6.3, '1206x2622', 120, 5, ['iphone17']),
  device('Apple iPhone', 'ios', 'phone', 'iPhone 17 Pro', 6.3, '1206x2622', 120, 5, ['iphone17pro']),
  device('Apple iPhone', 'ios', 'phone', 'iPhone 17 Pro Max', 6.9, '1320x2868', 120, 5, ['iphone17promax']),
  device('Apple iPhone', 'ios', 'phone', 'iPhone 18 Pro', 6.3, '1206x2622', 120, 5, ['iphone18pro']),
  device('Apple iPhone', 'ios', 'phone', 'iPhone 18 Pro Max', 6.9, '1320x2868', 120, 5, ['iphone18promax']),

  // Apple iPad
  device('Apple iPad', 'ios', 'tablet', 'iPad A16', 10.9, '1640x2360', 60, 3, ['ipad a16', 'ipad 11']),
  device('Apple iPad', 'ios', 'tablet', 'iPad Air M3', 11, '1640x2360', 60, 4, ['ipad air', 'ipad air m3']),
  device('Apple iPad', 'ios', 'tablet', 'iPad Pro M5', 11, '1668x2420', 120, 5, ['ipad pro', 'ipad pro m5']),
  device('Apple iPad', 'ios', 'tablet', 'iPad Pro M5 13', 13, '2064x2752', 120, 5, ['ipad pro 13', 'ipad pro max']),
  device('Apple iPad', 'ios', 'tablet', 'iPad mini A17 Pro', 8.3, '1488x2266', 60, 4, ['ipad mini']),

  // Samsung
  device('Samsung', 'android', 'phone', 'Galaxy S24 Ultra', 6.8, '1440x3120', 120, 5, ['s24 ultra', 'sm s928']),
  device('Samsung', 'android', 'phone', 'Galaxy S25 Ultra', 6.9, '1440x3120', 120, 5, ['s25 ultra']),
  device('Samsung', 'android', 'phone', 'Galaxy S26 Ultra', 6.9, '1440x3120', 120, 5, ['s26 ultra']),
  device('Samsung', 'android', 'phone', 'Galaxy A54', 6.4, '1080x2340', 120, 3, ['a54']),
  device('Samsung', 'android', 'phone', 'Galaxy A16', 6.7, '1080x2340', 90, 2, ['a16']),
  device('Samsung', 'android', 'phone', 'Galaxy M15', 6.5, '1080x2340', 90, 2, ['m15']),
  device('Samsung', 'android', 'tablet', 'Galaxy Tab S9', 11, '1600x2560', 120, 4, ['tab s9']),
  device('Samsung', 'android', 'tablet', 'Galaxy Tab S10 Ultra', 14.6, '1848x2960', 120, 5, ['tab s10 ultra']),
  device('Samsung', 'android', 'tablet', 'Galaxy Tab A9+', 11, '1200x1920', 90, 2, ['tab a9 plus']),

  // Xiaomi
  device('Xiaomi', 'android', 'phone', 'Xiaomi 14', 6.36, '1200x2670', 120, 5, ['mi 14']),
  device('Xiaomi', 'android', 'phone', 'Xiaomi 15', 6.36, '1200x2670', 120, 5, ['mi 15']),
  device('Xiaomi', 'android', 'phone', 'Xiaomi 17 Pro', 6.3, '1200x2670', 120, 5, ['mi 17 pro']),
  device('Xiaomi', 'android', 'phone', 'Xiaomi 13T', 6.67, '1220x2712', 144, 4, ['13t']),
  device('Xiaomi', 'android', 'tablet', 'Xiaomi Pad 6', 11, '1800x2880', 144, 4, ['mi pad 6']),

  // Redmi
  device('Redmi', 'android', 'phone', 'Redmi Note 13 Pro', 6.67, '1220x2712', 120, 3, ['note 13 pro']),
  device('Redmi', 'android', 'phone', 'Redmi Note 14', 6.67, '1080x2400', 120, 3, ['note 14']),
  device('Redmi', 'android', 'phone', 'Redmi Note 15', 6.77, '1080x2400', 120, 3, ['note 15']),
  device('Redmi', 'android', 'phone', 'Redmi 13C', 6.74, '720x1650', 90, 1, ['redmi 13c']),
  device('Redmi', 'android', 'phone', 'Redmi A3', 6.71, '720x1650', 90, 1, ['redmi a3']),

  // POCO
  device('POCO', 'android', 'phone', 'POCO X6 Pro', 6.67, '1220x2712', 120, 4, ['x6 pro']),
  device('POCO', 'android', 'phone', 'POCO F6', 6.67, '1220x2712', 120, 4, ['f6']),
  device('POCO', 'android', 'phone', 'POCO M6 Pro', 6.79, '1080x2460', 120, 3, ['m6 pro']),

  // OPPO
  device('OPPO', 'android', 'phone', 'OPPO Reno 12', 6.7, '1080x2412', 120, 3, ['reno 12']),
  device('OPPO', 'android', 'phone', 'OPPO Reno 13', 6.59, '1256x2760', 120, 3, ['reno 13']),
  device('OPPO', 'android', 'phone', 'OPPO Find X8', 6.59, '1256x2760', 120, 5, ['find x8']),
  device('OPPO', 'android', 'tablet', 'OPPO Pad Air', 10.36, '1200x2000', 90, 2, ['pad air']),

  // vivo
  device('vivo', 'android', 'phone', 'vivo V30', 6.78, '1260x2800', 120, 3, ['v30']),
  device('vivo', 'android', 'phone', 'vivo X100 Pro', 6.78, '1260x2800', 120, 5, ['x100 pro']),
  device('vivo', 'android', 'phone', 'iQOO Z9', 6.78, '1260x2800', 120, 3, ['iqoo z9']),

  // realme
  device('realme', 'android', 'phone', 'realme 12 Pro', 6.7, '1080x2412', 120, 3, ['12 pro']),
  device('realme', 'android', 'phone', 'realme GT 6', 6.78, '1264x2780', 120, 4, ['gt 6']),
  device('realme', 'android', 'phone', 'realme Note 50', 6.74, '720x1600', 90, 1, ['note 50']),

  // Google Pixel
  device('Google Pixel', 'android', 'phone', 'Pixel 8', 6.2, '1080x2400', 120, 4, ['pixel8']),
  device('Google Pixel', 'android', 'phone', 'Pixel 9', 6.3, '1080x2424', 120, 4, ['pixel9']),
  device('Google Pixel', 'android', 'phone', 'Pixel 9 Pro XL', 6.8, '1344x2992', 120, 5, ['pixel 9 pro xl']),

  // OnePlus
  device('OnePlus', 'android', 'phone', 'OnePlus 12', 6.82, '1440x3168', 120, 5, ['oneplus12', 'op12']),
  device('OnePlus', 'android', 'phone', 'OnePlus 13', 6.82, '1440x3168', 120, 5, ['oneplus13', 'op13']),
  device('OnePlus', 'android', 'phone', 'OnePlus Nord 4', 6.74, '1240x2772', 120, 3, ['nord 4']),

  // Huawei
  device('Huawei', 'android', 'phone', 'Huawei P60 Pro', 6.67, '1220x2700', 120, 4, ['p60 pro']),
  device('Huawei', 'android', 'phone', 'Huawei Mate 60 Pro', 6.82, '1260x2720', 120, 4, ['mate 60 pro']),
  device('Huawei', 'android', 'phone', 'Honor X9b', 6.78, '1200x2652', 120, 3, ['honor x9b']),

  // Others
  device('Asus', 'android', 'phone', 'ROG Phone 9', 6.78, '1080x2400', 165, 5, ['rog 9', 'rog phone']),
  device('nubia', 'android', 'phone', 'RedMagic 10 Pro', 6.85, '1216x2688', 144, 5, ['redmagic 10']),
  device('Infinix', 'android', 'phone', 'Infinix Note 40', 6.78, '1080x2436', 120, 2, ['note 40']),
  device('Tecno', 'android', 'phone', 'Tecno Pova 6', 6.78, '1080x2436', 120, 2, ['pova 6']),
  device('Motorola', 'android', 'phone', 'Motorola Edge 50', 6.7, '1220x2712', 120, 3, ['edge 50']),
  device('Lenovo', 'android', 'tablet', 'Lenovo Legion Tab', 8.8, '1600x2560', 144, 4, ['legion tab']),
];
