export const paths = {
  network: 'M6.2 9.2 10 5m4 0 4 4.2M6.8 12l9.8-1M5 14l4.6 5m4.4.1 4.6-5.6M12 7v10 M5 8.5a2.8 2.8 0 1 0 .01 5.6A2.8 2.8 0 0 0 5 8.5 M12 1.6a2.7 2.7 0 1 0 .01 5.4A2.7 2.7 0 0 0 12 1.6 M19 8.2a2.8 2.8 0 1 0 .01 5.6A2.8 2.8 0 0 0 19 8.2 M12 17a2.8 2.8 0 1 0 .01 5.6A2.8 2.8 0 0 0 12 17',
  list: 'M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  help: 'M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0M9 9a3 3 0 1 1 5 2.2c-1.5 1-2 1.3-2 2.8M12 17h.01',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5.2 5.2',
  adjust: 'M3 6h6m4 0h8M3 17h11m4 0h3M13 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0M19 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
  users: 'M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m10.5-14a4 4 0 1 1-8 0 4 4 0 1 1 8 0m4-3.6a4 4 0 0 1 0 7.2M22 21v-2a4.3 4.3 0 0 0-3.7-4',
  archive: 'M3 4h18v5H3zm2 5v11h14V9m-9 4h4',
  type: 'M4 7V4h16v3M12 4v16m-3.5 0h7',
  link: 'M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.8 1.8M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.8-1.8',
  external: 'M14 3h7v7m0-7L10 14m0-9H4a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-6',
  plus: 'M5 12h14M12 5v14',
  minus: 'M5 12h14',
  focus: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 1v5m0 12v5M1 12h5m12 0h5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  expand: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  shrink: 'M9 3v6H3m18 0h-6V3M3 15h6v6m6 0v-6h6',
  shuffle: 'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2q2.2 0 4-2.6m6-7.9Q16.5 6 18 6h3m-3-3 3 3-3 3',
  close: 'M6 6l12 12M6 18 18 6',
  copy: 'M9 8h10a2 2 0 0 1 2 2v10a1 1 0 0 1-1 1H10a2 2 0 0 1-2-2V9a1 1 0 0 1 1-1M5 16H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v1',
  check: 'm4 12 5 5L20 6',
  right: 'm9 6 6 6-6 6',
  campus: 'M2 9 12 4l10 5-10 5zM6 11v5q6 5 12 0v-5M22 9v7',
  tech: 'm8 7-5 5 5 5m8-10 5 5-5 5M14 4l-4 16',
  study: 'M6.5 4h11v5c0 4-2 7-5.5 7S6.5 13 6.5 9zM6 6H2.5Q2 12 7 12m11-6h3.5Q22 12 17 12m-5 4v4m-4 1h8',
  games: 'M7 6h10c3 0 4 5 5 10 .5 3.8-2 4.8-4 2l-2-2H8l-2 2c-2 2.8-4.5 1.8-4-2C3 11 4 6 7 6zm0 3v4m-2-2h4m6 .8h.1m2.5-2h.1',
  hidden: 'M7 10V7a5 5 0 0 1 10 0v3M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2zM12 14v3',
  friends: 'M14 7.5a3.6 3.6 0 1 1-7.2 0 3.6 3.6 0 1 1 7.2 0M3 20v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1M17 4.5q5 3 0 6m1 3.8q4 1 3.5 5.5'
};

export function icon(name) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}

export const topics = {
  campus: { name: '校园生活', color: '#698fff', x: .31, y: .235 },
  tech: { name: '科技与 AI', color: '#36d9d0', x: .655, y: .205 },
  study: { name: '竞赛与学习', color: '#ffb852', x: .826, y: .51 },
  hidden: { name: '已隐藏', color: '#8992ad', x: .646, y: .776 },
  games: { name: '游戏与创作', color: '#ac83ff', x: .327, y: .81 },
  friends: { name: '兴趣与交流', color: '#59dca4', x: .16, y: .535 }
};
