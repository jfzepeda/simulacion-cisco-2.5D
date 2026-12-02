import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import TeamLanyardRail from '../components/ui/team-lanyard-rail.tsx';
import '../tailwind.css';

const NAMES = ['Juan Felipe Zepeda', 'Matías Hidalgo', 'Daniel Rodríguez', 'Mateo Flores Caballero', 'Pablo Ramírez'];

const items = NAMES.map((name, i) => ({
  id: String(i),
  name,
  role: 'Integrante del equipo',
  team: 'Laboratorio · Cisco',
  image: 'data:,', // sin foto: la imagen falla y el gafete muestra la silueta
  tone: i + 1,
}));

export default {
  id: 'team',
  kind: 'slide',
  title: 'Equipo',
  icon: 'users',
  color: '#1b2440',
  tag: 'Quiénes somos',
  bounds: { x0: -100, x1: 100, y0: -100, y1: 100 },
  html: `
    <span class="slide-kicker">Laboratorio de redes · Cisco</span>
    <h2>El equipo</h2>
    <div id="team-root"></div>`,

  create() {
    const root = createRoot(document.getElementById('team-root'));
    root.render(
      createElement(TeamLanyardRail, {
        items,
        autoplay: true,
        caption: 'Pasa el cursor por el riel para conocer a cada quien; jala un gafete o haz clic para voltearlo.',
        labels: { flip: 'Haz clic o pulsa Enter para voltear el gafete', back: 'Clic otra vez o Esc para regresarlo', show: 'Mostrar' },
      }),
    );
    return { dispose: () => root.unmount() };
  },
};
