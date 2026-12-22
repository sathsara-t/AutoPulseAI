export const VEHICLE_CATALOG = {
  Toyota: ["Aqua", "Prius", "Axio", "Allion", "Premio", "Corolla", "Vitz", "Yaris", "Raize", "C-HR", "Rush", "Land Cruiser", "Hilux", "Hiace", "KDH"],
  Honda: ["Civic", "Fit", "Grace", "Insight", "Vezel", "CR-V", "City", "Freed", "Jade"],
  Nissan: ["Leaf", "X-Trail", "Sunny", "March", "Note", "Navara"],
  Suzuki: ["Wagon R", "Alto", "Swift", "Every", "Baleno", "Celerio"],
  Mitsubishi: ["Montero", "Lancer", "Outlander", "Mirage", "Attrage"],
  Mazda: ["Axela", "Demio", "CX-5", "CX-3"],
  Daihatsu: ["Mira", "Move", "Terios"],
  Hyundai: ["i10", "i20", "Tucson", "Santa Fe"],
  Kia: ["Picanto", "Sportage", "Seltos"],
  BMW: ["3 Series", "5 Series", "X1", "X3", "X5"],
  "Mercedes-Benz": ["C-Class", "E-Class", "GLA", "GLC"],
  Micro: ["Panda", "Actyon", "Kyron"],
};

export const VEHICLE_MAKES = Object.keys(VEHICLE_CATALOG);

export function modelsForMake(make) {
  const match = VEHICLE_MAKES.find((item) => item.toLowerCase() === String(make || "").trim().toLowerCase());
  return match ? VEHICLE_CATALOG[match] : [];
}
