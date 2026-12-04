import {httpClient} from '../lib/httpClient';
import type {Application, ApplicationStatus, Program} from '../lib/enrollment';

export type ApplicationStats = {
  total: number;
  byStatus: Record<ApplicationStatus, number>;
  byProgram: Record<Program, Record<ApplicationStatus, number>>;
};

export type ApplicationListQuery = {
  status?: ApplicationStatus;
  program?: Program;
  search?: string;
  page: number;
};

export type ApplicationList = {
  items: Omit<Application, 'documents'>[];
  total: number;
  page: number;
  pageSize: number;
};

// Student
export async function submitApplication(form: FormData) {
  return (await httpClient.post<{application: Application}>('/applications', form)).data.application;
}

export async function getMyApplications() {
  return (await httpClient.get<{applications: Application[]}>('/applications/me')).data.applications;
}

export async function withdrawApplication(id: string) {
  await httpClient.delete(`/applications/${id}`);
}

/** Downloads one uploaded document (faculty, or the student who owns it). */
export async function fetchApplicationFile(applicationId: string, fileId: string) {
  return (await httpClient.get<Blob>(`/applications/${applicationId}/files/${fileId}`, {responseType: 'blob'})).data;
}

/** Opens an uploaded document in a new tab. Call from a click handler so the popup is allowed. */
export async function openApplicationFile(applicationId: string, fileId: string) {
  const tab = window.open('', '_blank');
  try {
    const url = URL.createObjectURL(await fetchApplicationFile(applicationId, fileId));
    if (tab) tab.location.href = url;
    else window.location.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  } catch (error) {
    tab?.close();
    throw error;
  }
}

// Faculty
export async function getStats() {
  return (await httpClient.get<{stats: ApplicationStats}>('/applications/stats')).data.stats;
}

export async function listApplications(query: ApplicationListQuery) {
  return (await httpClient.get<ApplicationList>('/applications', {params: query})).data;
}

export async function getApplication(id: string) {
  return (await httpClient.get<{application: Application}>(`/applications/${id}`)).data.application;
}

export async function decideApplication(
  id: string,
  body: {status: 'qualified' | 'not_qualified'; remarks?: string}
) {
  return (await httpClient.patch<{application: Application}>(`/applications/${id}/decision`, body)).data.application;
}

export async function resendLetter(id: string) {
  return (await httpClient.post<{application: Application}>(`/applications/${id}/letter`)).data.application;
}
