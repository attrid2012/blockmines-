import { BLOCKS } from './world.js';

export class UIManager {
  constructor() {
    this.inventory = [
      { id: 1, count: 16 },
      { id: 2, count: 16 },
      { id: 3, count: 16 },
      { id: 4, count: 8 },
      { id: 6, count: 0 },
      { id: 7, count: 4 }
    ];
    this.selectedSlot = 0;
    this.renderHotbar();
    this.setupCrafting();
  }

  getSelectedBlock() {
    const slot = this.inventory[this.selectedSlot];
    return slot && slot.count > 0 ? slot.id : null;
  }

  addItem(id, amount = 1) {
    const slot = this.inventory.find(s => s.id === id);
    if (slot) slot.count += amount;
    this.renderHotbar();
  }

  consumeSelected() {
    const slot = this.inventory[this.selectedSlot];
    if (slot && slot.count > 0) {
      slot.count--;
      this.renderHotbar();
    }
  }

  renderHotbar() {
    const bar = document.getElementById('hotbar');
    bar.innerHTML = '';
    this.inventory.forEach((slot, idx) => {
      const div = document.createElement('div');
      div.className = 'slot' + (idx === this.selectedSlot ? ' active' : '');
      div.innerHTML = `<strong>${BLOCKS[slot.id].name}</strong><span>x${slot.count}</span>`;
      bar.appendChild(div);
    });
  }

  setupCrafting() {
    const list = document.getElementById('craft-list');
    const btn = document.createElement('button');
    btn.textContent = 'Craft 4 Planks (Costs 1 Wood)';
    btn.onclick = () => {
      const wood = this.inventory.find(s => s.id === 4);
      if (wood && wood.count >= 1) {
        wood.count -= 1;
        this.addItem(6, 4);
      }
    };
    list.appendChild(btn);
  }

  updateHealth(hp) {
    document.getElementById('health-bar').textContent = 'Health: ' + '❤️'.repeat(Math.max(0, hp));
  }

  setDimensionUI(isEnd, dragonHp = 200) {
    document.getElementById('dimension-label').textContent =
      isEnd ? 'Dimension: The End' : 'Dimension: Overworld';
    const bossBar = document.getElementById('boss-bar');
    if (isEnd) {
      bossBar.classList.remove('hidden');
      document.getElementById('boss-hp').textContent = Math.max(0, dragonHp);
    } else {
      bossBar.classList.add('hidden');
    }
  }
}
