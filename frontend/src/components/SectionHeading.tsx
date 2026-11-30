import type {ReactNode} from 'react';

/** Centered section title over a huge faded word (the page's signature device). */
export function SectionHeading({watermark, title, children}: {watermark: string; title: string; children?: ReactNode}) {
  return (
    <div className="relative mb-8 pt-10 text-center sm:mb-12 sm:pt-14">
      <span aria-hidden="true" className="watermark">
        {watermark}
      </span>
      <h2 className="relative text-2xl font-semibold text-white sm:text-3xl">{title}</h2>
      {children && <p className="relative mx-auto mt-3 max-w-xl text-mist">{children}</p>}
    </div>
  );
}
