import './style.css';
import { SceneManager } from './core/scene';
import { SaveStore, getBrowserStorage } from './core/save';
import { createTitleScene } from './ui/title';
import { createGameScene } from './ui/game';
import { createLoomScene } from './ui/loom';

const root = document.getElementById('app');
if (!root) throw new Error('Missing #app element in index.html');

const save = new SaveStore(getBrowserStorage());
save.load();

const scenes = new SceneManager(root, save);
scenes.register('title', createTitleScene);
scenes.register('game', createGameScene);
scenes.register('loom', createLoomScene);
scenes.goTo('title');
