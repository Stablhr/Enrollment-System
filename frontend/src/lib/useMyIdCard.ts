import {useEffect, useState} from 'react';
import {fetchApplicationFile, getMyApplications} from '../api/applicationsApi';
import type {IdCardData} from '../components/IdLanyard';
import {useAuthStore} from '../stores/authStore';
import {formatDate} from './enrollment';
import type {Application} from './enrollment';

/**
 * The ID card for a qualified student.
 * shortcut: CVUS has no official student numbers yet, so the ID number is derived from the application id;
 * switch to the registrar's number once the system stores one.
 */
export function idCardFromApplication(app: Application, photoUrl?: string): IdCardData {
  const year = new Date(app.reviewedAt ?? app.createdAt).getFullYear();
  const serial = String(parseInt(app._id.slice(-6), 16) % 100000).padStart(5, '0');
  return {
    isSample: false,
    firstName: app.firstName,
    lastName: app.lastName,
    program: app.program,
    idNumber: `${year}-${serial}`,
    schoolYear: `${year}–${year + 1}`,
    photoUrl,
    backRows: [
      ['Date of birth', formatDate(app.birthDate)],
      ['Address', app.address],
      ['Email', app.email]
    ],
    // 09171234567 -> 0917 123 4567
    contactNumber: app.contactNumber.replace(/^(\d{4})(\d{3})(\d{4})$/, '$1 $2 $3')
  };
}

/**
 * When the signed-in student's application is qualified, returns their own ID card (with their uploaded
 * 2x2 photo); otherwise null, so callers show the sample. The card is tied to the account that loaded it,
 * so after a sign-out nobody else sees it.
 */
export function useMyIdCard(): IdCardData | null {
  const user = useAuthStore(s => s.user);
  const [loaded, setLoaded] = useState<{userId: string; card: IdCardData} | null>(null);

  useEffect(() => {
    if (!user || user.type !== 'user') return;
    let cancelled = false;
    let photoUrl: string | undefined;

    (async () => {
      const app = (await getMyApplications()).find(a => a.status === 'qualified');
      if (!app || cancelled) return;
      const photo = app.documents.find(d => d.kind === 'photo');
      if (photo) {
        try {
          const blob = await fetchApplicationFile(app._id, photo.file);
          // A PDF can't be shown in an <img>; the card falls back to initials.
          if (blob.type.startsWith('image/')) photoUrl = URL.createObjectURL(blob);
        } catch {
          // No photo: initials instead.
        }
      }
      if (cancelled) return;
      setLoaded({userId: user.id, card: idCardFromApplication(app, photoUrl)});
    })().catch(() => {
      // Couldn't load the application: keep the sample card.
    });

    return () => {
      cancelled = true;
      if (photoUrl) URL.revokeObjectURL(photoUrl);
    };
  }, [user]);

  return loaded && user && loaded.userId === user.id ? loaded.card : null;
}
