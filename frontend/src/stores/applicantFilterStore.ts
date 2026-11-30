import {create} from 'zustand';
import type {ApplicationStatus, Program} from '../lib/enrollment';

type ApplicantFilterState = {
  status: ApplicationStatus | 'all';
  program: Program | 'all';
  search: string;
  page: number;
  setStatus: (status: ApplicationStatus | 'all') => void;
  setProgram: (program: Program | 'all') => void;
  setSearch: (search: string) => void;
  setPage: (page: number) => void;
  reset: () => void;
};

const INITIAL = {status: 'all', program: 'all', search: '', page: 1} as const;

/** Shared by the faculty dashboard (stat cards set the tab) and the applicants list, and kept when visiting a detail page. */
export const useApplicantFilterStore = create<ApplicantFilterState>(set => ({
  ...INITIAL,
  setStatus: status => set({status, page: 1}),
  setProgram: program => set({program, page: 1}),
  setSearch: search => set({search, page: 1}),
  setPage: page => set({page}),
  reset: () => set(INITIAL)
}));
