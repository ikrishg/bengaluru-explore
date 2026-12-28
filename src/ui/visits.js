const PROJECT = import.meta.env?.VITE_CLARITY; // the code of a Microsoft Clarity project, given when the site is built. Usually none

export const areVisitsCounted = Boolean(PROJECT);

/** Counts visits. Clarity gets the address with the trip in it, but none of the words on the page */
export const countVisits = () => {
  if (!areVisitsCounted) return;
  document.documentElement.dataset.clarityMask = 'true';
  window.clarity ||= (...values) => (window.clarity.q ||= []).push(values);
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.clarity.ms/tag/${PROJECT}`;
  document.head.append(script);
};
