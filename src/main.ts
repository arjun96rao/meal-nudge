import './styles/base.css';
import './theme/tokens.css';
import './menu/menu.css';
import './hub/hub.css';
import './hub/packs.css';
import { initTheme } from './theme/theme';
import { mountPages } from './pages/pages';
import { mountMenu } from './menu/menu';
import { mountHub } from './hub/hub';

initTheme();
mountPages(document.getElementById('page-title')!, document.getElementById('page-body')!);
mountMenu(document.getElementById('menu-btn')!, document.getElementById('menu-root')!);
mountHub(document.getElementById('hub-root')!, document.getElementById('whisper')!);
