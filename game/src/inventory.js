// Emberfall Vale — the inventory: five small slots, counts, and the rules for
// spending one resource to save another.
export function createInventory() {
  return { wood: 0, stone: 0, berry: 0, meal: 0, torch: 0 };
}

export const INVENTORY_SLOTS = [
  { key: 'wood', label: 'Wood', icon: '🪵', hint: 'Chop trees' },
  { key: 'stone', label: 'Stone', icon: '🪨', hint: 'Mine rocks' },
  { key: 'berry', label: 'Berries', icon: '🫐', hint: 'Pick bushes — press 1 to eat' },
  { key: 'meal', label: 'Meal', icon: '🍲', hint: 'Cook at a fire — press 2 to eat' },
  { key: 'torch', label: 'Torch', icon: '🔥', hint: 'Crafted light for the night' },
];

export function addToInventory(inventory, key, amount = 1) {
  inventory[key] = (inventory[key] ?? 0) + amount;
  return inventory[key];
}

export function hasResources(inventory, cost) {
  return Object.entries(cost).every(([key, amount]) => (inventory[key] ?? 0) >= amount);
}

export function spendResources(inventory, cost) {
  if (!hasResources(inventory, cost)) return false;
  for (const [key, amount] of Object.entries(cost)) inventory[key] -= amount;
  return true;
}

export function inventoryTotal(inventory) {
  return Object.values(inventory).reduce((sum, n) => sum + n, 0);
}
