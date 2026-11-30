# Enrollment System Flowchart

```mermaid
flowchart TD
    subgraph Student
        S1[Sign up<br/>Verify email with code] --> S2[Log in<br/>Goes to student pages]
        S2 --> S3[Fill enrollment form<br/>Personal info, program, document uploads]
        S3 --> S4{Valid?}
        S4 -- No --> S3E[Show errors] --> S3
        S4 -- Yes --> S5[Status: pending<br/>Please wait for the result]
    end

    subgraph Faculty
        F1[Log in<br/>Goes to faculty pages] --> F2[Dashboard<br/>Counts per status]
        F2 --> F3[Applicant lists<br/>All, qualified, not qualified]
        F3 --> F4[Review application<br/>Check requirements]
        F4 --> F5{Decide}
    end

    S5 --> F3
    F5 -- Qualified --> R[Status saved<br/>Confirmation letter emailed]
    F5 -- Not qualified --> R
    R --> SR[Student sees result<br/>In app and in email]
    SR -- Not qualified --> S3
```

## Decisions so far

- **Roles:** Student and Faculty. Faculty accounts are created with the seed script (no faculty sign-up).
- **Frontend:** new Vite + React app (React Router DOM, Zustand, Axios, Tailwind CSS); the Express backend is reused.
- **Form:** personal info, previous school, chosen program, and uploaded documents.
- **Applications:** one active application per student; a student marked not qualified may apply again.
- **Programs:** BSIT, BSCS, BSBA, BSBM, HRM, Education, Multimedia Arts, Contemporary Music, Accounting, Criminology.

## Open

- Where uploaded files are stored (backend folder vs. MongoDB/Cloudinary) — depends on whether the app is deployed online.
