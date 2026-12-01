import { createCatalog } from "../shop/catalog.ts";

export const catalog = createCatalog([
  { sku: "CPU-7600", name: "AMD Ryzen 5 7600", brand: "AMD", model: "Ryzen 5 7600", family: "cpu",
    unitPriceCents: 19900, stock: 12, specs: { socket: "AM5", includesCooler: true, integratedGraphics: true, scores: { gaming: 100, rendering: 68 } } },
  { sku: "CPU-7900", name: "AMD Ryzen 9 7900", brand: "AMD", model: "Ryzen 9 7900", family: "cpu",
    unitPriceCents: 32900, stock: 6, specs: { socket: "AM5", includesCooler: true, integratedGraphics: true, scores: { gaming: 96, rendering: 100 } } },
  { sku: "MB-B650", name: "MSI PRO B650M-A WiFi", brand: "MSI", model: "PRO B650M-A WiFi", family: "motherboard",
    unitPriceCents: 14900, stock: 10, specs: { socket: "AM5", memoryType: "DDR5", formFactor: "Micro-ATX" } },
  { sku: "RAM-32", name: "Crucial 32 GB DDR5 Kit", brand: "Crucial", model: "32 GB DDR5 Kit", family: "memory",
    unitPriceCents: 8000, stock: 16, specs: { capacityGB: 32, memoryType: "DDR5" } },
  { sku: "SSD-1TB", name: "WD Blue SN580 1 TB NVMe SSD", brand: "WD", model: "Blue SN580", family: "storage",
    unitPriceCents: 6500, stock: 15, specs: { capacityGB: 1000, interface: "NVMe" } },
  { sku: "PSU-650", name: "Corsair RM650e 650 W", brand: "Corsair", model: "RM650e", family: "psu",
    unitPriceCents: 9000, stock: 8, specs: { watts: 650 } },
  { sku: "CASE-AIR", name: "Fractal Design Pop Mini Air", brand: "Fractal Design", model: "Pop Mini Air", family: "case",
    unitPriceCents: 8000, stock: 8, specs: { formFactor: "Micro-ATX" } },
  { sku: "GPU-ASUS-5090", name: "ASUS ROG Astral GeForce RTX 5090 32 GB", brand: "ASUS", model: "GeForce RTX 5090 ROG Astral", family: "gpu",
    unitPriceCents: 279999, stock: 2, specs: { memoryGB: 32 } },
  { sku: "GPU-MSI-5090", name: "MSI GeForce RTX 5090 Gaming Trio 32 GB", brand: "MSI", model: "GeForce RTX 5090 Gaming Trio", family: "gpu",
    unitPriceCents: 249999, stock: 3, specs: { memoryGB: 32 } },
]);
