import { isRoomId } from './voting-rules.mjs';

export const players = [
  { id: 'ken', name: 'Ken', character: 'ays-04', color: '#ffdf64' },
  { id: 'mia', name: 'Mia', character: 'ays-01', color: '#f5a8ee' },
  { id: 'jules', name: 'Jules', character: 'ays-02', color: '#a5edc2' },
  { id: 'alex', name: 'Alex', character: 'ays-03', color: '#a8c2ff' },
];

export function roomFromParams(params) {
  const room = params.get('room');
  return isRoomId(room) ? room : 'weekend';
}
