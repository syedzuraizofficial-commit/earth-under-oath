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

// Add #3d to the address to open the 3D courtroom (#spike opens the Task 4A test room). Everything else starts at the title screen.
const is3dHash = () => window.location.hash === '#3d' || window.location.hash === '#spike';
scenes.goTo(is3dHash() ? 'spike3d' : 'title');
window.addEventListener('hashchange', () => {
  if (is3dHash() && scenes.current() !== 'spike3d') scenes.goTo('spike3d');
});
