import './style.css';
import { SceneManager } from './core/scene';
import { SaveStore, getBrowserStorage } from './core/save';
import { createTitleScene } from './ui/title';
import { createGameScene } from './ui/game';
import { createLoomScene } from './ui/loom';
import { createSpike3DScene } from './ui/spike3d';

const root = document.getElementById('app');
if (!root) throw new Error('Missing #app element in index.html');

const save = new SaveStore(getBrowserStorage());
save.load();

const scenes = new SceneManager(root, save);
scenes.register('title', createTitleScene);
scenes.register('game', createGameScene);
scenes.register('loom', createLoomScene);
scenes.register('spike3d', createSpike3DScene);

// Development preview: add #3d to the address to open the 3D test room. Everything else starts at the title screen.
scenes.goTo(window.location.hash === '#3d' ? 'spike3d' : 'title');
window.addEventListener('hashchange', () => {
  if (window.location.hash === '#3d' && scenes.current() !== 'spike3d') scenes.goTo('spike3d');
});
