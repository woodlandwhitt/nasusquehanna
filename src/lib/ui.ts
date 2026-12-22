import { createContext, useContext } from 'react';
import type { ReadPage, Tab } from '../App';
import type { Note } from './journal';
import type { Session } from './sessions';

/** Things any screen can open. */
export interface Ui {
  go: (tab: Tab, page?: ReadPage) => void;
  openMeeting: (id: string) => void;
  openNote: (note: Note) => void;
  play: (session: Session) => void;
  help: () => void;
}
export const UiContext = createContext<Ui>(null as unknown as Ui);
export const useUi = () => useContext(UiContext);
