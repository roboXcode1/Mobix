// SAMPLE DATA ONLY. These are not showroom products: they are never sent to the API,
// can't be ordered, and their prices are invented examples in US dollars.
// Images are loaded from the addresses below and belong to their owners.

export const DEMO_CATEGORIES = ["Smartphones", "Smartwatches", "Laptops", "Tablets", "Headphones", "Earbuds", "Accessories"] as const;
export type DemoCategory = (typeof DEMO_CATEGORIES)[number];

export interface DemoProduct {
  name: string; brand: string; category: DemoCategory; price: number; was?: number; description: string;
  image: string; source: { label: string; url: string };
  /** The photo has a black background. */
  dark?: boolean;
}

const WIKI = "https://thumb.wikimedia.org/wikipedia/commons/thumb/";
const NEWS = "https://www.apple.com/newsroom/images/";
const LOGI = "https://resource.logitech.com/c_fill,q_auto,f_auto,dpr_1.0/d_transparent.gif/content/dam/logitech/en/products/";
const SAM = "https://images.samsung.com/is/image/samsung/p6pim/au/";

const apple = { label: "Apple", url: "https://www.apple.com/newsroom/" };
const samsung = { label: "Samsung", url: "https://www.samsung.com/" };
const google = { label: "Google Store", url: "https://store.google.com/" };
const xiaomi = { label: "Xiaomi", url: "https://www.mi.com/global/" };
const logitech = { label: "Logitech", url: "https://www.logitech.com/" };
const anker = { label: "Anker", url: "https://www.anker.com/" };
const commons = (file: string) => ({ label: "Wikimedia Commons (author and licence)", url: `https://commons.wikimedia.org/wiki/File:${file}` });

export const DEMO_PRODUCTS: DemoProduct[] = [
  { name: "iPhone 17 Pro Max", brand: "Apple", category: "Smartphones", price: 1199, dark: true, source: apple,
    description: "Large-screen Pro iPhone with the A19 Pro chip and a triple 48MP camera system.",
    image: `${NEWS}2025/09/apple-unveils-iphone-17-pro-and-iphone-17-pro-max/article/Apple-iPhone-17-Pro-color-lineup-250909_inline.jpg.large.jpg` },
  { name: "iPhone 16 Pro", brand: "Apple", category: "Smartphones", price: 899, was: 999, dark: true, source: apple,
    description: "Titanium Pro iPhone with a 6.3-inch display and 5x telephoto camera.",
    image: `${NEWS}2024/09/apple-debuts-iphone-16-pro-and-iphone-16-pro-max/tile/Apple-iPhone-16-Pro-hero-240909-lp.jpg.og.jpg` },
  { name: "Galaxy S25 Ultra", brand: "Samsung", category: "Smartphones", price: 1199, was: 1299, source: commons("Samsung_Galaxy_S25_Ultra.jpg"),
    description: "Flagship Galaxy with a built-in S Pen and a 200MP main camera.",
    image: `${WIKI}b/b0/Samsung_Galaxy_S25_Ultra.jpg/960px-Samsung_Galaxy_S25_Ultra.jpg` },
  { name: "Galaxy Z Fold 7", brand: "Samsung", category: "Smartphones", price: 1999, source: samsung,
    description: "Thin book-style foldable with a large inner screen for multitasking.",
    image: "https://img.global.news.samsung.com/global/wp-content/uploads/2025/07/Samsung-Mobile-Galaxy-Unpacked-July-2025-Galaxy-Z-Fold7-PR_thumb728.jpg" },
  { name: "Pixel 10 Pro", brand: "Google", category: "Smartphones", price: 999, source: google,
    description: "Google's compact Pro phone with Gemini features and a triple camera.",
    image: "https://lh3.googleusercontent.com/cUnl8qDLSpzTlH9_9fIEpNHq8EiVH-JwF-r0FPGha83zS26d0FO4LYUxYDU-k3CO6VDt9pyMOHWXiSvvFcenGccNM5B1L8TVO-2OtA=w1000-rj-sc0xffffffff" },
  { name: "Xiaomi 15 Ultra", brand: "Xiaomi", category: "Smartphones", price: 1099, source: xiaomi,
    description: "Camera-focused flagship with a Leica quad-camera system.",
    image: "https://i02.appmifile.com/492_operatorx_operatorx_opx/02/03/2025/5667c36c15d47b90d0faa7ac23c9f276.png" },
  { name: "OnePlus 13", brand: "OnePlus", category: "Smartphones", price: 799, was: 899, source: commons("OnePlus_13_back.jpg"),
    description: "Fast flagship with a long-lasting battery and quick charging.",
    image: `${WIKI}1/14/OnePlus_13_back.jpg/960px-OnePlus_13_back.jpg` },

  { name: "Apple Watch Series 11", brand: "Apple", category: "Smartwatches", price: 399, source: apple,
    description: "Everyday smartwatch with health, sleep and fitness tracking.",
    image: `${NEWS}2025/09/apple-debuts-apple-watch-series-11-featuring-groundbreaking-health-insights/tile/Apple-Watch-Series-11-hero-250909-lp.jpg.og.jpg` },
  { name: "Galaxy Watch Ultra", brand: "Samsung", category: "Smartwatches", price: 649, source: samsung,
    description: "Rugged titanium watch made for outdoor and water sports.",
    image: "https://image-us.samsung.com/us/watches/galaxy-watch8/images/ultra/galaxy-watch-ultra-2025-kv-localized-mo.jpg" },
  { name: "Pixel Watch 4", brand: "Google", category: "Smartwatches", price: 349, source: google,
    description: "Domed round display with Fitbit health tracking.",
    image: "https://lh3.googleusercontent.com/w9Cg4SUSgG06-xVxxeAEdCpym4mnMf9kGv4X0hsKCY7KnDMwc4CFqdDqBn1rEPUtxgR_uMtnyT-AW7aLDbZ9o7Qgl11GlRhsDw=w1600-nu-rj-sc0xffffffff" },
  { name: "Garmin Venu 3", brand: "Garmin", category: "Smartwatches", price: 449, source: { label: "Garmin", url: "https://www.garmin.com/" },
    description: "GPS fitness watch with multi-day battery life.",
    image: "https://res.garmin.com/en/products/010-02784-01/v/cf-lg.jpg" },

  { name: "MacBook Pro M5", brand: "Apple", category: "Laptops", price: 1599, source: apple,
    description: "14-inch professional laptop with the Apple M5 chip.",
    image: `${NEWS}2025/10/new-ipad-pro-14-inch-macbook-pro-and-apple-vision-pro-now-available/article/Apple-MacBook-Pro-14-in-space-black_big.jpg.large.jpg` },
  { name: "Dell XPS 14", brand: "Dell", category: "Laptops", price: 1699, source: { label: "Dell", url: "https://www.dell.com/" },
    description: "Slim premium Windows laptop with a 14-inch display.",
    image: "https://i.dell.com/assetlink/img/en/laptop-dell-da14260t-yl-oled-gallery-1-dl114c19-large.png?fmt=png-alpha&wid=800&hei=600" },
  { name: "ROG Zephyrus G16", brand: "ASUS", category: "Laptops", price: 1999, was: 2199, source: { label: "ASUS ROG", url: "https://rog.asus.com/" },
    description: "Portable 16-inch gaming laptop with an OLED screen.",
    image: "https://dlcdnwebimgs.asus.com/gain/ECB739CB-4E3F-4B1E-89DF-A17A9D75E2DD" },
  { name: "HP Spectre x360", brand: "HP", category: "Laptops", price: 1449, source: commons("Hp_Spectre_x360.jpg"),
    description: "Convertible laptop with a 360-degree hinge and touch screen.",
    image: `${WIKI}5/57/Hp_Spectre_x360.jpg/960px-Hp_Spectre_x360.jpg` },

  { name: "iPad Pro M5", brand: "Apple", category: "Tablets", price: 999, dark: true, source: apple,
    description: "Thin pro tablet with the Apple M5 chip and OLED display.",
    image: `${NEWS}2025/10/apple-introduces-the-powerful-new-ipad-pro-with-the-m5-chip/tile/Apple-iPad-Pro-hero-251015-lp.jpg.og.jpg` },
  { name: "Galaxy Tab S10 Ultra", brand: "Samsung", category: "Tablets", price: 1199, source: samsung,
    description: "Very large AMOLED tablet with S Pen support.",
    image: `${SAM}sm-x920nzaaxsa/gallery/au-galaxy-tab-s10-ultra-sm-x920-sm-x920nzaaxsa-543559825?$1164_776_PNG$` },
  { name: "Xiaomi Pad 7 Pro", brand: "Xiaomi", category: "Tablets", price: 449, source: xiaomi,
    description: "11.2-inch high-refresh tablet for work and entertainment.",
    image: "https://i02.appmifile.com/632_operatorx_operatorx_opx/02/03/2025/c931d20df92afeb3a220331837da4b43.png" },

  { name: "Sony WH-1000XM6", brand: "Sony", category: "Headphones", price: 449, source: { label: "Sony", url: "https://electronics.sony.com/" },
    description: "Over-ear noise-cancelling wireless headphones.",
    image: "https://d1ncau8tqf99kp.cloudfront.net/converted/152005_original_local_1200x1050_v3_converted.webp" },
  { name: "AirPods Pro 3", brand: "Apple", category: "Earbuds", price: 249, source: apple,
    description: "In-ear earbuds with active noise cancellation.",
    image: "https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/airpods-pro-3-hero-select-202509?wid=1200&hei=630&fmt=jpeg&qlt=95" },
  { name: "Galaxy Buds3 Pro", brand: "Samsung", category: "Earbuds", price: 199, was: 249, source: samsung,
    description: "Stem-design earbuds with noise cancellation.",
    image: `${SAM}2407/gallery/au-galaxy-buds3-pro-r630-sm-r630nzaaasa-542133659?$624_468_PNG$` },

  { name: "AirTag", brand: "Apple", category: "Accessories", price: 29, source: apple,
    description: "Small tracker that helps you find keys and bags.",
    image: "https://store.storeimages.cdn-apple.com/1/as-images.apple.com/is/airtag-og-202601?wid=1200&hei=630&fmt=jpeg&qlt=95" },
  { name: "Anker Laptop Power Bank", brand: "Anker", category: "Accessories", price: 99, source: anker,
    description: "High-capacity power bank with built-in USB-C cable.",
    image: "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A1383011-F0_A1383H11_Product_Image.png?width=800" },
  { name: "Anker MagGo Wireless Charger", brand: "Anker", category: "Accessories", price: 29, source: anker,
    description: "Magnetic wireless charging pad.",
    image: "https://cdn.shopify.com/s/files/1/0743/7769/1325/files/A25M2011_Rich_image_TD07_AR_V1.png?width=800" },
  { name: "Samsung 45W Fast Charger", brand: "Samsung", category: "Accessories", price: 39, source: commons("SAMSUNG_EP-T4510_45W_POWER_ADAPER_BLACK.jpg"),
    description: "USB-C wall adapter with 45W fast charging.",
    image: `${WIKI}0/00/SAMSUNG_EP-T4510_45W_POWER_ADAPER_BLACK.jpg/960px-SAMSUNG_EP-T4510_45W_POWER_ADAPER_BLACK.jpg` },
  { name: "Logitech MX Master 3S", brand: "Logitech", category: "Accessories", price: 99, source: logitech,
    description: "Ergonomic wireless mouse with a fast scroll wheel.",
    image: `${LOGI}mice/mx-master-3s/2025-update/mx-master-3s-bluetooth-edition-top-view-graphite-new-1.png` },
  { name: "Logitech MX Mechanical Keyboard", brand: "Logitech", category: "Accessories", price: 169, source: logitech,
    description: "Low-profile wireless mechanical keyboard.",
    image: `${LOGI}keyboards/mx-mechanical/migration-assets-for-delorean-2025/gallery/mx-mechanical-top-view-graphite-us.png` },
];

const norm = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, "");

/** Applies the phone page's search words, brand name and category name to the samples. */
export function findDemo({ keyword = "", brand = "", category = "" }) {
  const k = norm(keyword), b = norm(brand), c = norm(category).replace(/s$/, "");
  return DEMO_PRODUCTS.filter((p) =>
    (!k || norm(`${p.brand} ${p.name}`).includes(k)) &&
    (!b || b.includes(norm(p.brand))) &&
    (!c || norm(p.category).replace(/s$/, "") === c));
}
