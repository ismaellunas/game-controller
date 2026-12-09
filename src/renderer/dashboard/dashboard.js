'use strict';

const grid = document.getElementById('game-grid');

function buildCard(game) {
  const card = document.createElement('button');
  card.className = 'game-card';

  const title = document.createElement('h2');
  title.textContent = game.title;

  const description = document.createElement('p');
  description.textContent = game.description;

  card.appendChild(title);
  card.appendChild(description);
  card.addEventListener('click', () => {
    window.ipcBridge.invoke('dashboard:launch-game', game.id);
  });

  return card;
}

async function init() {
  const list = await window.ipcBridge.invoke('dashboard:list-games');
  grid.innerHTML = '';
  list.forEach((game) => grid.appendChild(buildCard(game)));
}

init();
