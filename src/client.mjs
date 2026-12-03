import {mountExperiments} from './experiments.mjs';

const reading = document.body.dataset.reading;
try {
  if (reading) localStorage.setItem('arphysics-reading',reading);
  const resume = document.querySelector('[data-resume]');
  const last = localStorage.getItem('arphysics-reading');
  if (resume && last && /^(topics\/[a-z-]+|paragraphs\/v[123]-\d+)\/$/.test(last)) resume.href=last;
} catch {
  // The catalog link still works when storage is unavailable.
}

function openLinkedSection() {
  const target=document.getElementById(location.hash.slice(1));
  if(target?.matches('.sections details')) target.open=true;
}
openLinkedSection();
window.addEventListener('hashchange',openLinkedSection);

mountExperiments();
